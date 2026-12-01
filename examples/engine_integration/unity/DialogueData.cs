/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

using System.Collections.Generic;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq; // for JToken
using UnityEngine.Scripting; // for [Preserve]

namespace Alvaro.DialogueSystem
{
    //////////////////////////////////////////////////////////////////////
    // RUNTIME ///////////////////////////////////////////////////////////
    //////////////////////////////////////////////////////////////////////

    public enum VariableType
    {
        None,
        Text,
        Number,
        Bool,
        Choice,
        //
        TextList // for a node's var which is an array of params, for example?
    }

    public static class NodeType
    {
        public const string Start = "start";
        public const string ShowText = "show_text";
        public const string BranchValues = "branch_values";
        public const string BranchCondition = "branch_condition";
        public const string ExecuteAction = "execute_action";
        public const string SetVariable = "set_variable";
        public const string ShowChoices = "show_choices";
    }

    public class DialogueData
    {
        // tree
        public Dictionary<string, Node> m_nodes;
        public HashSet<string> m_anchors;
        // bb
        public Dictionary<string, BlackboardVariable> m_variables;
        public HashSet<string> m_actions;
    }

    public class Node
    {
        public string m_type;
        public Dictionary<string, NodeVariable> m_variables;
        public List<string> m_outputs;
    }

    public struct NodeVariable
    {
        public VariableType m_type;
        public string m_stringValue;
        public float m_numberValue;
        public bool m_boolValue;
        public List<string> m_stringListValue;

        public static NodeVariable FromString(string value)
        {
            return new NodeVariable
            {
                m_type = VariableType.Text,
                m_stringValue = value
            };
        }

        public static NodeVariable FromNumber(float value)
        {
            return new NodeVariable
            {
                m_type = VariableType.Number,
                m_numberValue = value
            };
        }

        public static NodeVariable FromBool(bool value)
        {
            return new NodeVariable
            {
                m_type = VariableType.Bool,
                m_boolValue = value
            };
        }

        public static NodeVariable FromStringList(List<string> value)
        {
            return new NodeVariable
            {
                m_type = VariableType.TextList,
                m_stringListValue = value
            };
        }
    }

    public class BlackboardVariable
    {
        public string m_id;
        public VariableType m_type;
        public bool m_isInternal;
        public bool m_canWrite;
        public string m_stringValue;
        public float m_numberValue;
        public bool m_boolValue;
        public List<string> m_choiceOptions;

        // String (Text / Choice)
        public bool TrySet(string value)
        {
            if (!m_canWrite) return false;

            if (m_type == VariableType.Text)
            {
                m_stringValue = value;
                return true;
            }

            if (m_type == VariableType.Choice)
            {
                if (m_choiceOptions != null && !m_choiceOptions.Contains(value))
                    return false;

                m_stringValue = value;
                return true;
            }

            return false;
        }

        // Number
        public bool TrySet(float value)
        {
            if (!m_canWrite || m_type != VariableType.Number)
                return false;

            m_numberValue = value;
            return true;
        }

        // Bool
        public bool TrySet(bool value)
        {
            if (!m_canWrite || m_type != VariableType.Bool)
                return false;

            m_boolValue = value;
            return true;
        }

        // All
        public bool TrySet(NodeVariable value)
        {
            switch (value.m_type)
            {
                case VariableType.Text: return TrySet(value.m_stringValue);
                case VariableType.Number: return TrySet(value.m_numberValue);
                case VariableType.Bool: return TrySet(value.m_boolValue);
                default: return false;
            }
        }
    }

    //////////////////////////////////////////////////////////////////////
    // JSON LOADING //////////////////////////////////////////////////////
    //////////////////////////////////////////////////////////////////////

    [Preserve]
    public class JsonFile
    {
        [JsonProperty("version")]
        public string Version { get; set; }

        [JsonProperty("type")]
        public string Type { get; set; }

        [JsonProperty("treeData")]
        public Dictionary<string, JsonNode> TreeData { get; set; }

        [JsonProperty("blackboard")]
        public JsonBlackboard Blackboard { get; set; }
    }

    [Preserve]
    public class JsonNode
    {
        [JsonProperty("type")]
        public string Type { get; set; }

        [JsonProperty("vars")]
        public Dictionary<string, JToken> Variables { get; set; }

        [JsonProperty("outputs")]
        public List<string> Outputs { get; set; }
    }

    [Preserve]
    public class JsonBlackboard
    {
        [JsonProperty("variables")]
        public List<JsonBlackboardVariable> Variables { get; set; }

        [JsonProperty("actions")]
        public List<JsonBlackboardItem> Actions { get; set; }

        [JsonProperty("anchors")]
        public List<JsonBlackboardItem> Anchors { get; set; }
    }

    [Preserve]
    public class JsonBlackboardVariable
    {
        [JsonProperty("id")]
        public string Id { get; set; }

        [JsonProperty("type")]
        public string Type { get; set; }

        [JsonProperty("isInternal")]
        public bool IsInternal { get; set; }

        [JsonProperty("canWrite")]
        public bool CanWrite { get; set; }

        [JsonProperty("default_value")]
        public JToken DefaultValue { get; set; }

        [JsonProperty("choice_options")]
        public List<string> ChoiceOptions { get; set; }
    }

    [Preserve]
    public class JsonBlackboardItem
    {
        [JsonProperty("id")]
        public string Id { get; set; }
    }
}



