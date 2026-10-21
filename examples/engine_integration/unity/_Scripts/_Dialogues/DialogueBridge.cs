using UnityEngine;

namespace Alvaro
{
    public partial class DialogueBridge : MonoBehaviour
    {
        public object GetDialogueVar(string varId)
        {
            return GetGeneratedVar(varId);
        }

        public void SetDialogueVar(string varId, object newValue)
        {
            SetGeneratedVar(varId, newValue);
        }
    }
}