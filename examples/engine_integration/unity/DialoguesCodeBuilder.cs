/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

using System;
using System.Linq;
using System.Text;

public class DialoguesCodeBuilder
{
    private readonly StringBuilder m_sb = new();
    private int m_indentLevel = 0;

    public override string ToString() => m_sb.ToString();

    public void AppendLine(string line = "")
    {
        if (string.IsNullOrEmpty(line))
        {
            m_sb.AppendLine();
            return;
        }

        m_sb.Append(' ', m_indentLevel * 4);
        m_sb.AppendLine(line);
    }

    public void AppendPreservedCode(string rawBlock)
    {
        if (string.IsNullOrWhiteSpace(rawBlock)) return;

        // just in case
        string[] lines = rawBlock.Replace("\r\n", "\n").Split('\n');

        int minIndent = lines
            .Skip(1) // ignore the first as the regex trimmed the initial spaces
            .Where(l => !string.IsNullOrWhiteSpace(l)) // ignore empty lines
            .Select(l => l.TakeWhile(c => c == ' ').Count()) // count the spaces
            .DefaultIfEmpty(0) // just in case there's only one line
            .Min();

        // reindent with the target indentation
        for (int i = 0; i < lines.Length; i++)
        {
            string line = lines[i];
            if (string.IsNullOrWhiteSpace(line))
            {
                m_sb.AppendLine();
                continue;
            }

            if (i > 0 && line.Length >= minIndent)
                line = line.Substring(minIndent);

            AppendLine(line.TrimEnd());
        }
    }

    // BLOCK ///////////////////////////////////////

    // NOTE: Block must be called inside a using for this to work
    public IDisposable Block(string header = "", string closingSuffix = "")
    {
        if (!string.IsNullOrEmpty(header))
            AppendLine(header);

        AppendLine("{");
        m_indentLevel++;
        return new BlockScope(this, closingSuffix);
    }

    private readonly struct BlockScope : IDisposable
    {
        private readonly DialoguesCodeBuilder m_builder;
        private readonly string m_suffix;

        public BlockScope(DialoguesCodeBuilder builder, string suffix)
        {
            m_builder = builder;
            m_suffix = suffix;
        }

        // NOTE: called when exiting the using
        public void Dispose()
        {
            m_builder.m_indentLevel = Math.Max(0, m_builder.m_indentLevel - 1);
            m_builder.AppendLine("}" + m_suffix);
        }
    }
}
