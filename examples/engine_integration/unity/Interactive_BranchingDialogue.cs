/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

using System.Collections.Generic;
using UnityEngine;
using System.IO;
using Alvaro.DialogueSystem;
using System.Text.RegularExpressions;

// NOTE: I've deleted the parts of this file that are not related to the dialogue code
// so it's easier to find the relevant code

namespace Alvaro
{
    public class Interactive_BranchingDialogue : Interactive
    {
        //////////////////////////////////////////////////////////////////////
        // PARAMS ////////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        [Header("DATA")]
        public string m_dialogueId;
        public BlackboardBridge m_bridge;

        PlayerUI_HUD m_hud;
        PlayerUI_Dialogue m_dialogueUI;
        bool m_isPrintingLine = false;
        Queue<string> m_dialogueLines = new();
        float m_cooldownTime;

        Dialogues m_dialogues;
        DialogueData m_data;
        Dictionary<string, string> m_loc;

        string m_prevNodeId;
        string m_nextNodeId;

        bool m_lastStopWasChoice = true;

        //////////////////////////////////////////////////////////////////////
        // STATE /////////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        public enum State { Inactive, NavigatingNodes, ShowingText, ShowingChoices, EndReached }
        public State m_state;

        void SetState(State newState)
        {
            m_state = newState;
        }

        //////////////////////////////////////////////////////////////////////
        //  //////////////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        public override void Start()
        {
            base.Start();
            m_primaryActionType = ActionType.Talk;
            if (m_primaryActionVerb == ActionVerb.Default) m_primaryActionVerb = ActionVerb.Talk;
            m_interactiveType = InteractiveType.Dialogue;

            m_dialogues = Dialogues.Instance;

            m_cooldownTime = 0;

            // NOTE: loading dialogue data here instead of in InitDialogue as I was previously doing
            // easier for save/load, so the state is always valid, but less performant?
            m_data = Dialogues.LoadDialogueFile(m_dialogueId + ".dialogue");
            if (m_saveData != null)
            {
                LoadDialogueSaveData();
            }
        }

        public override void UsingStart()
        {
            m_dialogueUI.Open(ExitPressed, NextPressed, NextPressed, OnPrintCompleted, OnCharacterPrinted);
            m_dialogueLines.Clear();

            InitDialogue();
        }

        public override void UsingEnd()
        {
            m_hud.ChangeState(PlayerUI_HUD.State.Normal);
            m_dialogueUI.Close();

            OnExit();
        }

        public override void UsingUpdate()
        {
            if (m_state == State.ShowingText || m_state == State.EndReached)
            {
                if (Input.Instance.GetGUISelectDown())
                {
                    NextPressed();
                }
                else if (Input.Instance.GetGUIExitDown() || Input.Instance.GetGUIBackDown())
                {
                    ExitPressed();
                }
            }
            else if (m_state == State.ShowingChoices)
            {
                if (Input.Instance.GetGUIDialogueOption1Down())
                {
                    m_dialogueUI.ClickChoiceButton(0);
                }
                else if (Input.Instance.GetGUIDialogueOption2Down())
                {
                    m_dialogueUI.ClickChoiceButton(1);
                }
                else if (Input.Instance.GetGUIDialogueOption3Down())
                {
                    m_dialogueUI.ClickChoiceButton(2);
                }
                else if (Input.Instance.GetGUIDialogueOption4Down())
                {
                    m_dialogueUI.ClickChoiceButton(3);
                }
            }
        }

        //////////////////////////////////////////////////////////////////////
        // UI ////////////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        void NextPressed()
        {
            if (!m_isPrintingLine)
            {
                if (m_dialogueLines.Count > 0)
                {
                    ShowNextLine();
                }
            }
            else
            {
                m_dialogueUI.SkipText();
            }
        }

        void ExitPressed()
        {
            if (m_state == State.EndReached)
            {
                ExitDialogue();
            }
        }

        //////////////////////////////////////////////////////////////////////
        // CORE //////////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        void StartCoolDown()
        {
            m_cooldownTime = 1;
            m_primaryActionType = ActionType.NonInteractive;
        }

        void SetNextNodeId(string nodeId)
        {
            m_prevNodeId = m_nextNodeId;
            m_nextNodeId = nodeId;
        }

        // TODO: call when language is changed in the preferences?
        void ReloadLocalizedTexts()
        {
            m_loc = m_dialogues.LoadLocalizationFile(m_dialogueId + ".loc");
        }

        void InitDialogue()
        {
            SetNextNodeId(null);
            SetState(State.NavigatingNodes);

            ReloadLocalizedTexts();

            if (m_data != null)
            {
                foreach (KeyValuePair<string, Node> kvp in m_data.m_nodes)
                {
                    if (string.Equals(kvp.Value.m_type, "start", System.StringComparison.Ordinal))
                    {
                        SetNextNodeId(kvp.Key);
                        break;
                    }
                }

                if (m_bridge != null)
                {
                    m_bridge.OnStart();
                }

                EvaluateNextNode();
            }
            else
            {
                Logger.LogError("[BranchingDialogue] m_data is null !!!");
            }
        }

        void ExitDialogue()
        {
            if (m_bridge != null)
            {
                m_bridge.OnEnd();
            }
            m_dialogueUI.Close();
        }

        void OnExit()
        {
            SetNextNodeId(null);
            SetState(State.Inactive);
            StartCoolDown();
        }

        void EvaluateNextNode()
        {
            SetState(State.NavigatingNodes);

            if (m_nextNodeId == null)
            {
                SetState(State.EndReached);
                if (m_lastStopWasChoice)
                {
                    ExitDialogue();
                }
                else
                {
                    ShowPrompts(PromptsState.End);
                }
                return;
            }

            Node node = m_data.m_nodes[m_nextNodeId];

            switch (node.m_type)
            {
                case NodeType.Start:
                    {
                        SetNextNodeId(node.m_outputs[0]);
                    }
                    break;

                case NodeType.BranchValues:
                    {
                        BlackboardVariable variable = GetBlackboardVariable(node.m_variables["var_id_0"].m_stringValue);
                        List<string> possibleValues = node.m_variables["var_val_0"].m_stringListValue;
                        int index = (variable != null && possibleValues != null) ? possibleValues.IndexOf(variable.m_stringValue) : -1;
                        if (node.m_outputs == null && node.m_outputs.Count < possibleValues.Count + 1)
                        {
                            Logger.LogError("[BranchingDialogue] Branch value node has more options than outputs.");
                        }
                        if (index != -1)
                        {
                            SetNextNodeId(node.m_outputs[index]);
                        }
                        else
                        {
                            SetNextNodeId(node.m_outputs[^1]);
                        }
                    }
                    break;

                case NodeType.BranchCondition:
                    {
                        BlackboardVariable blackboardVariable = GetBlackboardVariable(node.m_variables["var_id_0"].m_stringValue);
                        string conditionType = node.m_variables["condition_0"].m_stringValue;
                        NodeVariable conditionVariable = node.m_variables["var_val_0"];
                        if (EvaluateCondition(blackboardVariable, conditionType, conditionVariable))
                        {
                            SetNextNodeId(node.m_outputs[0]);
                        }
                        else
                        {
                            SetNextNodeId(node.m_outputs[1]);
                        }
                    }
                    break;

                case NodeType.SetVariable:
                    {
                        SetBlackboardVariableValue(node.m_variables["var_id_0"].m_stringValue, node.m_variables["var_val_0"]);
                        SetNextNodeId(node.m_outputs[0]);
                    }
                    break;

                case NodeType.ExecuteAction:
                    {
                        ExecuteAction(node.m_variables["action_id_0"].m_stringValue, node.m_variables["action_params_0"].m_stringListValue);
                        SetNextNodeId(node.m_outputs[0]);
                    }
                    break;

                case NodeType.ShowText:
                    {
                        m_lastStopWasChoice = false;
                        SetNextNodeId(node.m_outputs[0]);
                        SetState(State.ShowingText);
                        // TODO: check var type?
                        if (!m_loc.TryGetValue(node.m_variables["text_0"].m_stringValue, out string lines))
                        {
                            lines = "";
                        }
                        LoadLines(lines);
                        ShowNextLine();
                    }
                    return;

                case NodeType.ShowChoices:
                    {
                        m_lastStopWasChoice = true;
                        SetState(State.ShowingChoices);
                        for (int i = 0; i < 4; i++)
                        {
                            if (node.m_outputs.Count > i && node.m_outputs[i] != null)
                            {
                                EvaluateChoiceOutputNode(m_data.m_nodes[node.m_outputs[i]], i);
                            }
                            else
                            {
                                m_dialogueUI.InitChoiceButton(i, "", null, false);
                            }
                        }
                        m_dialogueUI.SetButtonsState(PlayerUI_Dialogue.ButtonsState.Choices);
                    }
                    return;

                default:
                    {
                        Logger.LogError("[BranchingDialogue] Unimplemented node type: " + node.m_type);
                        ExitDialogue();
                    }
                    return;
            }

            EvaluateNextNode();
        }

        void EvaluateChoiceOutputNode(Node node, int index)
        {
            if (node.m_type == "choice_text")
            {
                if (!m_loc.TryGetValue(node.m_variables["text_0"].m_stringValue, out string choiceText))
                {
                    choiceText = "";
                }
                string outputNodeId = node.m_outputs[0];
                m_dialogueUI.InitChoiceButton(index, choiceText, () =>
                {
                    m_nextNodeId = outputNodeId;
                    EvaluateNextNode();
                }, true);
            }
            else if (node.m_type == "choice_condition")
            {
                BlackboardVariable blackboardVariable = GetBlackboardVariable(node.m_variables["var_id_0"].m_stringValue);
                string conditionType = node.m_variables["condition_0"].m_stringValue;
                NodeVariable conditionVariable = node.m_variables["var_val_0"];
                if (EvaluateCondition(blackboardVariable, conditionType, conditionVariable))
                {
                    EvaluateChoiceOutputNode(m_data.m_nodes[node.m_outputs[0]], index);
                }
                else
                {
                    m_dialogueUI.InitChoiceButton(index, "", null, false);
                }
            }
            else
            {
                Logger.LogError("[BranchingDialogue] Unimplemented choice output node type: " + node.m_type);
            }
        }

        void ExecuteAction(string id, List<string> parameters)
        {
            if (id.StartsWith("da_"))
            {
                if (m_bridge != null && m_bridge.TryExecuteAction(id, parameters))
                {
                    return;
                }
            }
            else if (id.StartsWith("pa_"))
            {
                // TODO: project blackboard execute action
            }
            Logger.LogError($"[BranchingDialogue] Couldn't execute the action: {id}");
        }

        BlackboardVariable GetBlackboardVariable(string id)
        {
            if (id.StartsWith("dv_"))
            {
                if (m_data.m_variables.TryGetValue(id, out BlackboardVariable variable))
                {
                    if (variable.m_isInternal)
                    {
                        return variable;
                    }
                    else
                    {
                        if (m_bridge != null && m_bridge.TryGetBlackboardVariable(id, out variable))
                        {
                            return variable;
                        }
                    }
                }
            }
            else if (id.StartsWith("pv_"))
            {
                // TODO: project blackboard get
            }
            Logger.LogError($"[BranchingDialogue] Couldn't get the blackboard variable: {id}");
            return null;
        }

        void SetBlackboardVariableValue<T>(string id, T value)
        {
            if (id.StartsWith("dv_"))
            {
                if (m_data.m_variables.TryGetValue(id, out BlackboardVariable variable))
                {
                    switch (value)
                    {
                        case string stringValue:
                            if (variable.TrySet(stringValue)) return;
                            break;
                        case float numberValue:
                            if (variable.TrySet(numberValue)) return;
                            break;
                        case bool boolValue:
                            if (variable.TrySet(boolValue)) return;
                            break;
                        case NodeVariable nodeVariableValue:
                            if (variable.TrySet(nodeVariableValue)) return;
                            break;
                        default:
                            Logger.LogError($"[BranchingDialogue] Unsupported blackboard variable type: {typeof(T)}");
                            return;
                    }
                }
            }
            else if (id.StartsWith("pv_"))
            {
                // TODO: project blackboard set
            }
            Logger.LogError($"[BranchingDialogue] Couldn't set the blackboard variable: {id}");
        }

        void LogNodeVariables(Node node)
        {
            if (node.m_variables != null)
            {
                foreach (KeyValuePair<string, NodeVariable> variableKvp in node.m_variables)
                {
                    NodeVariable value = variableKvp.Value;
                    string logValue;
                    switch (value.m_type)
                    {
                        case VariableType.Text:
                            logValue = $"\"{value.m_stringValue}\"";
                            break;
                        case VariableType.Number:
                            logValue = value.m_numberValue.ToString();
                            break;
                        case VariableType.Bool:
                            logValue = value.m_boolValue.ToString();
                            break;
                        case VariableType.TextList:
                            string listItems = value.m_stringListValue != null ? string.Join(", ", value.m_stringListValue) : "";
                            logValue = $"[{listItems}]";
                            break;
                        default:
                            logValue = "null";
                            break;
                    }
                }
            }
        }

        //////////////////////////////////////////////////////////////////////
        // DIALOGUE TEXT /////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        public void LoadLines(string textId)
        {
            StringReader reader = new(textId);
            string line;

            m_dialogueLines.Clear();

            while (true)
            {
                line = reader.ReadLine();
                if (line != null)
                {
                    m_dialogueLines.Enqueue(line);
                }
                else
                {
                    break;
                }
            }

            reader.Close();
        }

        private void OnCharacterPrinted(string printedCharacter)
        {
            // Do not play a sound for whitespace
            if (printedCharacter == " " || printedCharacter == "\n")
            {
                return;
            }

            m_dialogueUI.PlayTypeLetterSound();
        }

        protected void OnPrintCompleted()
        {
            m_isPrintingLine = false;
            if (m_dialogueLines.Count <= 0)
            {
                ShowPrompts(PromptsState.None);
                EvaluateNextNode();
            }
            else
            {
                ShowPrompts(PromptsState.Next);
            }
            EndLine();
        }

        protected virtual void ShowNextLine()
        {
            m_isPrintingLine = true;
            string text = m_dialogueLines.Dequeue();
            m_dialogueUI.TypeText(ConvertBBCodeToUnity(text));
            ShowPrompts(PromptsState.Skip);
        }

        protected virtual void EndLine()
        {
        }

        //////////////////////////////////////////////////////////////////////
        // BB-STYLE CODES ////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        private static readonly Dictionary<string, string> CustomColors = new(System.StringComparer.OrdinalIgnoreCase)
        {
            { "green", "#00ff00" },
            { "red", "#ff0000" },
        };

        public static string ConvertBBCodeToUnity(string text)
        {
            if (string.IsNullOrEmpty(text))
                return text;
            // [b], [i], [u], [s]
            text = Regex.Replace(text, @"\[(/?[bius])\]", "<$1>", RegexOptions.IgnoreCase);
            // [color=value]
            text = Regex.Replace(text, @"\[color=([^\]]+)\]", match =>
            {
                // replace color names with my custom colors if available
                string valueMatch = match.Groups[1].Value.Trim();
                if (CustomColors.TryGetValue(valueMatch, out string hexValue))
                {
                    return $"<color={hexValue}>";
                }
                return $"<color={valueMatch}>";
            }, RegexOptions.IgnoreCase);
            //[/color]
            text = Regex.Replace(text, @"\[/color\]", "</color>", RegexOptions.IgnoreCase);
            return text;
        }


        public static string ReplaceIdTags(string text)
        {
            if (string.IsNullOrEmpty(text))
                return text;
            return Regex.Replace(text, @"\[id=([^\]]+)\]", match =>
            {
                string idValue = match.Groups[1].Value;
                // TODO: Implement!!
                string replacement = idValue;
                return replacement;
            }, RegexOptions.IgnoreCase);
        }

        //////////////////////////////////////////////////////////////////////
        // CONDITIONS ////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        static bool EvaluateCondition(
        BlackboardVariable blackboardVariable,
        string conditionType,
        NodeVariable conditionVariable)
        {
            if (blackboardVariable == null)
            {
                Logger.LogError("[BranchingDialogue] BlackboardVariable is null.");
                return false;
            }

            switch (blackboardVariable.m_type)
            {
                case VariableType.Number:
                    if (TryGetConditionFloat(conditionVariable, out float targetNumber))
                    {
                        return EvaluateNumber(blackboardVariable.m_numberValue, conditionType, targetNumber);
                    }
                    Logger.LogError($"[BranchingDialogue] Could not convert NodeVariable ({conditionVariable.m_type}) to Number.");
                    return false;

                case VariableType.Bool:
                    if (TryGetConditionBool(conditionVariable, out bool targetBool))
                    {
                        return EvaluateBool(blackboardVariable.m_boolValue, conditionType, targetBool);
                    }
                    Logger.LogError($"[BranchingDialogue] Could not convert NodeVariable ({conditionVariable.m_type}) to Bool.");
                    return false;

                case VariableType.Text:
                case VariableType.Choice:
                    if (TryGetConditionString(conditionVariable, out string targetString))
                    {
                        return EvaluateString(blackboardVariable.m_stringValue, conditionType, targetString);
                    }
                    Logger.LogError($"[BranchingDialogue] Could not convert NodeVariable ({conditionVariable.m_type}) to String.");
                    return false;

                default:
                    Logger.LogError($"[BranchingDialogue] Unsupported BlackboardVariableType: {blackboardVariable.m_type}");
                    return false;
            }
        }

        static bool TryGetConditionFloat(NodeVariable var, out float result)
        {
            result = 0f;
            switch (var.m_type)
            {
                case VariableType.Number:
                    result = var.m_numberValue;
                    return true;
                case VariableType.Text:
                    return float.TryParse(var.m_stringValue, System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out result);
                default:
                    return false;
            }
        }

        static bool TryGetConditionBool(NodeVariable var, out bool result)
        {
            result = false;
            switch (var.m_type)
            {
                case VariableType.Bool:
                    result = var.m_boolValue;
                    return true;
                case VariableType.Text:
                    return bool.TryParse(var.m_stringValue, out result);
                default:
                    return false;
            }
        }

        static bool TryGetConditionString(NodeVariable var, out string result)
        {
            result = string.Empty;
            if (var.m_type == VariableType.Text)
            {
                result = var.m_stringValue ?? string.Empty;
                return true;
            }
            return false;
        }

        static bool EvaluateNumber(float left, string condition, float right)
        {
            switch (condition)
            {
                case "equal": return Mathf.Approximately(left, right);
                case "greater": return left > right;
                case "greaterOrEqual": return left > right || Mathf.Approximately(left, right);
                case "less": return left < right;
                case "lessOrEqual": return left < right || Mathf.Approximately(left, right);
                default:
                    Logger.LogError($"[BranchingDialogue] Condition '{condition}' is not supported for Number variables.");
                    return false;
            }
        }

        static bool EvaluateBool(bool left, string condition, bool right)
        {
            if (condition == "equal")
            {
                return left == right;
            }
            Logger.LogError($"[BranchingDialogue] Condition '{condition}' is not supported for Bool variables.");
            return false;
        }

        static bool EvaluateString(string left, string condition, string right)
        {
            if (condition == "equal")
            {
                return string.Equals(a, b, System.StringComparison.Ordinal);
            }
            Logger.LogError($"[BranchingDialogue] Condition '{condition}' is not supported for Text/Choice variables.");
            return false;
        }
    }
}
