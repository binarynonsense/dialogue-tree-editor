/**
 * @license
 * Copyright 2026 Álvaro García
 * www.binarynonsense.com
 * SPDX-License-Identifier: BSD-2-Clause
 */

using System.Collections.Generic;
using UnityEngine;

namespace Alvaro.DialogueSystem
{
    public class BlackboardBridge : MonoBehaviour
    {
        public virtual bool TryGetBlackboardVariable(string id, out BlackboardVariable variable)
        {
            variable = null;
            return false;
        }

        public virtual bool TrySetBlackboardVariable<T>(string id, T value)
        {
            return false;
        }

        public virtual bool TryExecuteAction(string id, List<string> parameters)
        {
            return false;
        }

        public virtual void OnStart()
        {
        }

        public virtual void OnEnd()
        {
        }
    }
}
