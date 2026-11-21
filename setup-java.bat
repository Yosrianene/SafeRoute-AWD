@echo off
echo ============================================
echo   Diagnostic Java - SafeRoute
echo ============================================
echo.

echo [1] Verification de java dans PATH:
where java 2>nul
if %errorlevel% neq 0 echo    -> java non trouve dans PATH

echo.
echo [2] Verification JAVA_HOME:
if defined JAVA_HOME (
    echo    JAVA_HOME = %JAVA_HOME%
) else (
    echo    JAVA_HOME non defini
)

echo.
echo [3] Recherche JDK installe:
dir "C:\Program Files\Java\" /b 2>nul
dir "C:\Program Files\Eclipse Adoptium\" /b 2>nul
dir "C:\Program Files\Microsoft\" /b /ad 2>nul | findstr /i jdk
dir "C:\Program Files\OpenJDK\" /b 2>nul

echo.
echo [4] Version Java (si disponible):
java -version 2>&1

echo.
echo ============================================
echo Copiez ce resultat et donnez-le a l'agent.
echo ============================================
pause
