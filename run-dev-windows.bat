:: extract the bat's path
set "CLEAN_PATH=%~dp0"
:: replace backslashes (\) with forward slashes (/)
:: ref: string replacement pattern: %variable:search=replace%
set "CLEAN_PATH=%CLEAN_PATH:\=/%"

@"%~dp0bin\neutralino-win_x64.exe" --path="%CLEAN_PATH%"