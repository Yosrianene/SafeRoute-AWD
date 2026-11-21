@echo off
echo ============================================
echo   SafeRoute - Route Service Launcher
echo ============================================
echo.

:: Chercher Java automatiquement
set JAVA_FOUND=0

:: Verifier Java dans Program Files
for /d %%i in ("C:\Program Files\Java\jdk*") do (
    set "JAVA_HOME=%%i"
    set JAVA_FOUND=1
)

:: Verifier Eclipse Adoptium (Temurin)
if %JAVA_FOUND%==0 (
    for /d %%i in ("C:\Program Files\Eclipse Adoptium\jdk*") do (
        set "JAVA_HOME=%%i"
        set JAVA_FOUND=1
    )
)

:: Verifier Microsoft OpenJDK
if %JAVA_FOUND%==0 (
    for /d %%i in ("C:\Program Files\Microsoft\jdk*") do (
        set "JAVA_HOME=%%i"
        set JAVA_FOUND=1
    )
)

:: Verifier OpenJDK
if %JAVA_FOUND%==0 (
    for /d %%i in ("C:\Program Files\OpenJDK\jdk*") do (
        set "JAVA_HOME=%%i"
        set JAVA_FOUND=1
    )
)

:: Verifier via registry
if %JAVA_FOUND%==0 (
    for /f "tokens=2*" %%a in ('reg query "HKLM\SOFTWARE\JavaSoft\JDK" /v CurrentVersion 2^>nul') do set JDK_VER=%%b
    if defined JDK_VER (
        for /f "tokens=2*" %%a in ('reg query "HKLM\SOFTWARE\JavaSoft\JDK\%JDK_VER%" /v JavaHome 2^>nul') do (
            set "JAVA_HOME=%%b"
            set JAVA_FOUND=1
        )
    )
)

if %JAVA_FOUND%==0 (
    echo [ERREUR] Java JDK non trouve sur ce systeme!
    echo.
    echo Telechargez JDK 17 ici:
    echo https://adoptium.net/temurin/releases/?version=17
    echo.
    echo Choisissez: Windows x64 - .msi - installez puis relancez ce script.
    echo.
    pause
    exit /b 1
)

echo [OK] Java trouve: %JAVA_HOME%
set "PATH=%JAVA_HOME%\bin;%PATH%"
echo.

:: Verifier Maven
where mvn >nul 2>&1
if %errorlevel% neq 0 (
    echo [INFO] Maven non trouve dans PATH, utilisation du Maven wrapper...
    if exist "mvnw.cmd" (
        set MVN=mvnw.cmd
    ) else (
        echo [ERREUR] Maven non trouve. Installez Maven ou utilisez le wrapper.
        echo Telechargez Maven: https://maven.apache.org/download.cgi
        pause
        exit /b 1
    )
) else (
    set MVN=mvn
    echo [OK] Maven trouve.
)

echo.
echo [LANCEMENT] Demarrage du Route Service sur http://localhost:8080
echo [SWAGGER]   http://localhost:8080/swagger-ui.html
echo [ACTUATOR]  http://localhost:8080/actuator/health
echo.
echo Appuyez sur Ctrl+C pour arreter le service.
echo.

%MVN% spring-boot:run

pause
