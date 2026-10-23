:: extract the bat's path, ~f will convert it to a full path
for %%I in ("%~dp0..\..") do set "CLEAN_PATH=%%~fI"
:: replace backslashes (\) with forward slashes (/)
:: ref: string replacement pattern: %variable:search=replace%
set "CLEAN_PATH=%CLEAN_PATH:\=/%"

@"%~dp0..\..\bin\neutralino-win_x64.exe" --path="%CLEAN_PATH%/src/"

