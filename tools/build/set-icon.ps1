# use c# and kernel32.dll methods to change the icon

param (
    [Parameter(Mandatory=$true)][string]$ExePath,
    [Parameter(Mandatory=$true)][string]$IcoPath
)

$code = @"
using System;
using System.IO;
using System.Runtime.InteropServices;

public class IconInjector {
    // import the API functions I'll need to edit the .exe's resources
    [DllImport("kernel32.dll", SetLastError = true)]
    static extern IntPtr BeginUpdateResource(string pFileName, [MarshalAs(UnmanagedType.Bool)] bool bDeleteExistingResources);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool UpdateResource(IntPtr hUpdate, IntPtr lpType, IntPtr lpName, ushort wLanguage, byte[] lpData, uint cbData);

    [DllImport("kernel32.dll", SetLastError = true)]
    static extern bool EndUpdateResource(IntPtr hUpdate, bool fDiscard);

    //////////////

    public static void InjectIcon(string exePath, string icoPath) {
        byte[] icoBytes = File.ReadAllBytes(icoPath);
        // get how many icon sizes the ico contains
        int count = BitConverter.ToUInt16(icoBytes, 4);

        IntPtr hUpdate = BeginUpdateResource(exePath, false);
        if (hUpdate == IntPtr.Zero) throw new Exception("Failed to open the EXE for resource updates.");

        // icon group directory header (6 bytes + 14 bytes per icon)
        byte[] groupData = new byte[6 + (count * 14)];
        Array.Copy(icoBytes, 0, groupData, 0, 6);

        for (int i = 0; i < count; i++) {
            int srcOffset = 6 + (i * 16);
            int dstOffset = 6 + (i * 14);

            // copy the icon metadata (size, color depth...) into the group
            // directory
            Array.Copy(icoBytes, srcOffset, groupData, dstOffset, 12);
            
            // assign a 1-based resource id to this icon size
            ushort id = (ushort)(i + 1);
            BitConverter.GetBytes(id).CopyTo(groupData, dstOffset + 12);

            // get the raw image bytes and write them as an RT_ICON (type 3)
            // resource
            int imgSize = BitConverter.ToInt32(icoBytes, srcOffset + 8);
            int imgOffset = BitConverter.ToInt32(icoBytes, srcOffset + 12);
            byte[] imgData = new byte[imgSize];
            Array.Copy(icoBytes, imgOffset, imgData, 0, imgSize);

            UpdateResource(hUpdate, (IntPtr)3, (IntPtr)id, 0, imgData, (uint)imgData.Length);
        }

        // write the icon group directory as RT_GROUP_ICON (type 14) at id 1 
        // this overrides the default icon
        UpdateResource(hUpdate, (IntPtr)14, (IntPtr)1, 0, groupData, (uint)groupData.Length);

        // save and close
        if (!EndUpdateResource(hUpdate, false)) throw new Exception("Failed to commit resource updates.");
    }
}
"@

# compile the code into a .NET dll in memory (IconInjector) and run the code
Add-Type -TypeDefinition $code
[IconInjector]::InjectIcon((Resolve-Path $ExePath).Path, (Resolve-Path $IcoPath).Path)
Write-Host "Icon updated successfully."
