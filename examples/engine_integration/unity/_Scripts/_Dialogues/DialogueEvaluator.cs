using System;
using System.Collections.Generic;
using UnityEngine;

// TODO: logic gates / group conditions are not yet implemented in the Dialogue Editor
// some of this code is for reference in case I do it.

namespace Alvaro
{
    public enum LogicGate
    {
        AND,
        OR
    }

    public enum ConditionType
    {
        Equal,
        NotEqual,
        LessThan,
        GreaterThanOrEqual,
        Contains,
        Between,
        Unknown
    }

    [Serializable]
    public class DialogueCondition
    {
        public string varId;
        public string type;
        public string condition;
        public object targetValue;
    }

    public class DialogueEvaluator
    {
        private DialogueBridge m_bridge;

        private static readonly Dictionary<string, ConditionType> ConditionMap = new(StringComparer.OrdinalIgnoreCase)
        {
            // NOTE: make sure these match their JS code counterpart
            { "EQUAL", ConditionType.Equal },
            { "NOT_EQUAL", ConditionType.NotEqual },
            { "LESS_THAN", ConditionType.LessThan },
            { "GREATER_THAN_OR_EQUAL", ConditionType.GreaterThanOrEqual },
            { "CONTAINS", ConditionType.Contains },
            { "BETWEEN", ConditionType.Between }
        };

        public DialogueEvaluator(DialogueBridge bridge) { m_bridge = bridge; }

        public bool EvaluateGroup(List<DialogueCondition> conditions, LogicGate gate)
        {
            if (conditions == null || conditions.Count == 0) return true;

            foreach (var cond in conditions)
            {
                bool result = Evaluate(cond.varId, cond.type, cond.condition, cond.targetValue);

                if (gate == LogicGate.AND && !result) return false;
                if (gate == LogicGate.OR && result) return true;
            }

            return gate == LogicGate.AND;
        }

        public bool EvaluateRange(float current, float min, float max)
        {
            return current >= min && current <= max;
        }

        public bool Evaluate(string varId, string type, string condition, object targetValue)
        {
            object inGameValue = m_bridge.GetDialogueVar(varId);

            if (!ConditionMap.TryGetValue(condition, out ConditionType condEnum))
            {
                Debug.LogError($"[DialogueEvaluator] Unknown condition identifier text string: '{condition}' on variable '{varId}'");
                condEnum = ConditionType.Unknown;
            }

            switch (type.ToLower())
            {
                case "number":
                    float currentFloat = Convert.ToSingle(inGameValue);
                    switch (condEnum)
                    {
                        case ConditionType.GreaterThanOrEqual:
                            return currentFloat >= Convert.ToSingle(targetValue);
                        case ConditionType.LessThan:
                            return currentFloat < Convert.ToSingle(targetValue);
                        case ConditionType.Equal:
                            return Mathf.Approximately(currentFloat, Convert.ToSingle(targetValue));
                        case ConditionType.Between:
                            if (targetValue is float[] rangeArray && rangeArray.Length >= 2)
                            {
                                return EvaluateRange(currentFloat, rangeArray[0], rangeArray[1]);
                            }
                            if (targetValue is int[] intArray && intArray.Length >= 2)
                            {
                                return EvaluateRange(currentFloat, intArray[0], intArray[1]);
                            }
                            if (targetValue is object[] objArray && objArray.Length >= 2)
                            {
                                return EvaluateRange(currentFloat, Convert.ToSingle(objArray[0]), Convert.ToSingle(objArray[1]));
                            }
                            if (targetValue is List<float> floatList && floatList.Count >= 2)
                            {
                                return EvaluateRange(currentFloat, floatList[0], floatList[1]);
                            }
                            if (targetValue is string rawString)
                            {
                                string[] tokens = rawString.Split(',');
                                if (tokens.Length >= 2 &&
                                    float.TryParse(tokens[0].Trim(), out float minStr) &&
                                    float.TryParse(tokens[1].Trim(), out float maxStr))
                                {
                                    return EvaluateRange(currentFloat, minStr, maxStr);
                                }
                            }
                            return false;
                        default:
                            return false;
                    }

                case "bool":
                    bool currentBool = Convert.ToBoolean(inGameValue);
                    bool targetBool = Convert.ToBoolean(targetValue);
                    switch (condEnum)
                    {
                        case ConditionType.Equal:
                            return currentBool == targetBool;
                        case ConditionType.NotEqual:
                            return currentBool != targetBool;
                        default:
                            return false;
                    }

                case "text":
                    string currentText = Convert.ToString(inGameValue);
                    string targetText = Convert.ToString(targetValue);
                    switch (condEnum)
                    {
                        case ConditionType.Equal:
                            return currentText.Equals(targetText, StringComparison.OrdinalIgnoreCase);
                        case ConditionType.NotEqual:
                            return !currentText.Equals(targetText, StringComparison.OrdinalIgnoreCase);
                        case ConditionType.Contains:
                            return currentText.IndexOf(targetText, StringComparison.OrdinalIgnoreCase) >= 0;
                        default:
                            return false;
                    }
            }
            return false;
        }
    }
}
