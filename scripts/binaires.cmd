@echo off
rem Met l'executable de l'outil dans bin\ (appele par demarrer_TOOTH_DENTAIRE.cmd, depuis la racine).
rem Avec cargo sur le poste : compile ici, toujours a jour avec les sources.
rem Sinon : telecharge depuis GitHub (publication "binaires", compilee par la CI a chaque
rem envoi sur main), une fois par version : bin\commit dit de quelle version il vient.
rem TOOTH_DEPOT : un autre depot que celui de GitHub (essais de la CI, sur un faux serveur local).
setlocal
rem copie de production (archive tooth-prod, sans les sources) : l'executable est deja la
if not exist Cargo.toml if exist bin\tooth.exe exit /b 0
if not exist bin mkdir bin
where cargo >nul 2>nul
if not errorlevel 1 (
  cargo build --release -p tooth --bins || exit /b 1
  copy /y target\release\*.exe bin\ >nul 2>nul
  exit /b 0
)
set DEPOT=https://github.com/pilou33620/tooth_dentaire
if defined TOOTH_DEPOT set DEPOT=%TOOTH_DEPOT%
rem git portable (MinGit) pose par installation\Installer.bat, sinon le git du PATH
set GIT=git
if exist .mingit\cmd\git.exe set GIT=.mingit\cmd\git.exe
set ICI=
for /f %%c in ('%GIT% rev-parse HEAD 2^>nul') do set ICI=%%c
set LA=
if exist bin\commit set /p LA=<bin\commit
if exist bin\tooth.exe if defined ICI if "%ICI%"=="%LA%" exit /b 0
echo   Telechargement de tooth (windows-x86_64)...
curl -fsSL -o bin\.archive.zip %DEPOT%/releases/download/binaires/tooth-windows-x86_64.zip || goto echec
curl -fsSL -o bin\.empreinte %DEPOT%/releases/download/binaires/tooth-windows-x86_64.zip.sha256 || goto echec
rem l'archive doit avoir l'empreinte SHA-256 publiee avec elle : tronquee ou alteree en route, elle est refusee
set ATTENDU=
set /p ATTENDU=<bin\.empreinte
set RECU=
for /f "skip=1 delims=" %%h in ('certutil -hashfile bin\.archive.zip SHA256') do if not defined RECU set RECU=%%h
set RECU=%RECU: =%
if /i not "%RECU%"=="%ATTENDU%" (
  echo   [!] Empreinte de l'archive incorrecte : archive refusee.
  goto echec
)
rem decompressee a part, puis installee : l'executable d'abord, "commit" en dernier. Si l'executable
rem ne peut pas etre remplace (outil encore ouvert), bin\commit garde l'ancienne version et le
rem telechargement est refait au prochain lancement (avant : "commit" neuf, executable ancien).
if exist bin\.neuf rmdir /s /q bin\.neuf
mkdir bin\.neuf
tar -xf bin\.archive.zip -C bin\.neuf || goto echec
for %%f in (bin\.neuf\*.exe) do move /y "%%f" bin\ >nul || goto echec
move /y bin\.neuf\commit bin\commit >nul || goto echec
rmdir /s /q bin\.neuf
del bin\.archive.zip bin\.empreinte >nul 2>nul
exit /b 0
:echec
if exist bin\.neuf rmdir /s /q bin\.neuf
del bin\.archive.zip bin\.empreinte >nul 2>nul
if exist bin\tooth.exe (
  echo   [!] Telechargement impossible : on garde l'executable deja present.
  exit /b 0
)
echo [X] Telechargement de tooth impossible.
echo     Installer Rust (https://rustup.rs) puis relancer : il sera compile ici.
exit /b 1
