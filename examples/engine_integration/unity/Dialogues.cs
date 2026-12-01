/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

using UnityEngine;
using System.Collections.Generic;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Alvaro.DialogueSystem;

namespace Alvaro
{
    public class Dialogues : MonoBehaviour
    {
        //////////////////////////////////////////////////////////////////////
        // SINGLETON /////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        private static Dialogues instance;
        public static Dialogues Instance
        {
            get
            {
                if (!instance)
                {
                    instance = (Dialogues)FindObjectOfType(typeof(Dialogues));
                    Logger.Log("[Dialogues] Dialogues.Instance: was null, tried to find one in the scene.");
                }
                return instance;
            }
        }

        //////////////////////////////////////////////////////////////////////
        // PARAMS ////////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        bool m_isInitialized = false;

        //////////////////////////////////////////////////////////////////////
        // CORE //////////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        public void Initialize()
        {
            if (!m_isInitialized)
            {
                DontDestroyOnLoad(gameObject);
                m_isInitialized = true;
            }
        }

        //////////////////////////////////////////////////////////////////////
        // DIALOGUES /////////////////////////////////////////////////////////
        //////////////////////////////////////////////////////////////////////

        const string FILES_FOLDER_PATH = "Dialogues/";

        public Dictionary<string, string> LoadLocalizationFile(string fileName)
        {
            TextAsset asset = Resources.Load<TextAsset>(FILES_FOLDER_PATH + fileName);
            if (asset == null)
            {
                Debug.LogError("[Dialogues] Couldn't load the file: Resources/" + FILES_FOLDER_PATH + fileName);
                return null;
            }
            Dictionary<string, string> locDict = JsonConvert.DeserializeObject<Dictionary<string, string>>(asset.text);
            return locDict;
        }

        public static DialogueData LoadDialogueFile(string fileName)
        {
            TextAsset asset = Resources.Load<TextAsset>(FILES_FOLDER_PATH + fileName);
            if (asset == null)
            {
                Debug.LogError("[Dialogues] Couldn't load the file: Resources/" + FILES_FOLDER_PATH + fileName);
                return null;
            }

            JsonFile jsonData = JsonConvert.DeserializeObject<JsonFile>(asset.text);
            Resources.UnloadAsset(asset);

            if (jsonData == null)
            {
                Debug.LogError("[Dialogues] Failed to deserialize the json file: " + fileName);
                return null;
            }

            // I convert the json data to something I can more easily use at runtime and save/load

            DialogueData data = new()
            {
                // tree
                m_nodes = ConvertDialogueNodes(jsonData.TreeData),
                m_anchors = new HashSet<string>(),
                // bb
                m_variables = new Dictionary<string, BlackboardVariable>(),
                m_actions = new HashSet<string>()
            };

            if (jsonData.Blackboard != null)
            {
                if (jsonData.Blackboard.Variables != null)
                {
                    foreach (JsonBlackboardVariable jsonVariable in jsonData.Blackboard.Variables)
                    {
                        if (string.IsNullOrEmpty(jsonVariable.Id)) continue;
                        data.m_variables[jsonVariable.Id] = ConvertDialogueBlackboardVariable(jsonVariable);
                    }
                }

                if (jsonData.Blackboard.Actions != null)
                {
                    foreach (JsonBlackboardItem item in jsonData.Blackboard.Actions)
                    {
                        if (!string.IsNullOrEmpty(item.Id))
                            data.m_actions.Add(item.Id);
                    }
                }

                if (jsonData.Blackboard.Anchors != null)
                {
                    foreach (JsonBlackboardItem item in jsonData.Blackboard.Anchors)
                    {
                        if (!string.IsNullOrEmpty(item.Id))
                            data.m_anchors.Add(item.Id);
                    }
                }
            }

            return data;
        }

        static Dictionary<string, Node> ConvertDialogueNodes(Dictionary<string, JsonNode> jsonNodes)
        {
            Dictionary<string, Node> result = new();
            if (jsonNodes == null) return result;

            foreach (KeyValuePair<string, JsonNode> kvp in jsonNodes)
            {
                JsonNode jsonNode = kvp.Value;
                Dictionary<string, NodeVariable> convertedVariables = new();

                if (jsonNode.Variables != null)
                {
                    foreach (KeyValuePair<string, JToken> variableKvp in jsonNode.Variables)
                    {
                        convertedVariables[variableKvp.Key] = ConvertDialogueNodeVariable(variableKvp.Value);
                    }
                }

                result[kvp.Key] = new Node
                {
                    m_type = jsonNode.Type,
                    m_variables = convertedVariables,
                    m_outputs = jsonNode.Outputs ?? new List<string>()
                };
            }

            return result;
        }

        static NodeVariable ConvertDialogueNodeVariable(JToken jsonVariable)
        {
            if (jsonVariable == null || jsonVariable.Type == JTokenType.Null)
                return default;

            switch (jsonVariable.Type)
            {
                case JTokenType.Boolean:
                    return NodeVariable.FromBool(jsonVariable.Value<bool>());

                case JTokenType.Integer:
                case JTokenType.Float:
                    return NodeVariable.FromNumber(jsonVariable.Value<float>());

                case JTokenType.Array:
                    List<string> list = new();
                    JArray array = (JArray)jsonVariable;
                    for (int i = 0; i < array.Count; i++)
                    {
                        list.Add(array[i].Value<string>());
                    }
                    return NodeVariable.FromStringList(list);

                case JTokenType.String:
                default:
                    return NodeVariable.FromString(jsonVariable.Value<string>());
            }
        }

        static BlackboardVariable ConvertDialogueBlackboardVariable(JsonBlackboardVariable jsonVariable)
        {
            BlackboardVariable variable = new()
            {
                m_id = jsonVariable.Id,
                m_isInternal = jsonVariable.IsInternal,
                m_canWrite = jsonVariable.CanWrite
            };

            switch (jsonVariable.Type)
            {
                case "number":
                    variable.m_type = VariableType.Number;
                    if (jsonVariable.DefaultValue != null && jsonVariable.DefaultValue.Type != JTokenType.Null)
                        variable.m_numberValue = jsonVariable.DefaultValue.Value<float>();
                    break;

                case "bool":
                    variable.m_type = VariableType.Bool;
                    if (jsonVariable.DefaultValue != null && jsonVariable.DefaultValue.Type != JTokenType.Null)
                        variable.m_boolValue = jsonVariable.DefaultValue.Value<bool>();
                    break;

                case "choice":
                    variable.m_type = VariableType.Choice;
                    variable.m_choiceOptions = jsonVariable.ChoiceOptions ?? new List<string>();
                    if (jsonVariable.DefaultValue != null && jsonVariable.DefaultValue.Type != JTokenType.Null)
                        variable.m_stringValue = jsonVariable.DefaultValue.Value<string>();
                    break;

                case "text":
                default:
                    variable.m_type = VariableType.Text;
                    if (jsonVariable.DefaultValue != null && jsonVariable.DefaultValue.Type != JTokenType.Null)
                        variable.m_stringValue = jsonVariable.DefaultValue.Value<string>();
                    break;
            }

            return variable;
        }

    }
}
