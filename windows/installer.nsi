; Installateur Windows de Flixi Wassali (sans droits administrateur).
; Crée un raccourci « Flixi Wassali » (bureau + menu Démarrer) qui ouvre l'application en fenêtre dédiée
; avec Microsoft Edge ou Google Chrome (un des deux est présent sur tous les PC Windows 10/11).
Unicode true
!include "MUI2.nsh"
!define APPNAME "Flixi Wassali"
!define APPURL "https://flixi-tawsil.vercel.app/"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\FlixiWassali"

Name "${APPNAME}"
OutFile "Flixi-Wassali-Setup.exe"
InstallDir "$LOCALAPPDATA\Flixi Wassali"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "flixi.ico"
!define MUI_UNICON "flixi.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\Lancer.cmd"
!define MUI_FINISHPAGE_RUN_TEXT "Ouvrir Flixi Wassali"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "French"

Var BROWSER

Section "Install"
  SetOutPath "$INSTDIR"
  File "flixi.ico"

  ; Navigateur : Edge, sinon Chrome
  StrCpy $BROWSER ""
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" ""
  ${If} $0 != ""
    StrCpy $BROWSER $0
  ${EndIf}
  ${If} $BROWSER == ""
    ReadRegStr $0 HKLM "SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
    ${If} $0 != ""
      StrCpy $BROWSER $0
    ${EndIf}
  ${EndIf}
  ${If} $BROWSER == ""
    ReadRegStr $0 HKCU "SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\chrome.exe" ""
    ${If} $0 != ""
      StrCpy $BROWSER $0
    ${EndIf}
  ${EndIf}
  ${If} $BROWSER == ""
    IfFileExists "$PROGRAMFILES32\Microsoft\Edge\Application\msedge.exe" 0 +2
      StrCpy $BROWSER "$PROGRAMFILES32\Microsoft\Edge\Application\msedge.exe"
  ${EndIf}
  ${If} $BROWSER == ""
    IfFileExists "$PROGRAMFILES\Google\Chrome\Application\chrome.exe" 0 +2
      StrCpy $BROWSER "$PROGRAMFILES\Google\Chrome\Application\chrome.exe"
  ${EndIf}

  ${If} $BROWSER != ""
    ; Lanceur
    FileOpen $1 "$INSTDIR\Lancer.cmd" w
    FileWrite $1 '@echo off$\r$\nstart "" "$BROWSER" --app=${APPURL}$\r$\n'
    FileClose $1
    CreateShortCut "$DESKTOP\${APPNAME}.lnk" "$BROWSER" "--app=${APPURL}" "$INSTDIR\flixi.ico" 0
    CreateDirectory "$SMPROGRAMS\${APPNAME}"
    CreateShortCut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$BROWSER" "--app=${APPURL}" "$INSTDIR\flixi.ico" 0
  ${Else}
    ; Aucun des deux : raccourci Internet (navigateur par défaut)
    FileOpen $1 "$INSTDIR\Lancer.cmd" w
    FileWrite $1 '@echo off$\r$\nstart "" "${APPURL}"$\r$\n'
    FileClose $1
    WriteIniStr "$INSTDIR\${APPNAME}.url" "InternetShortcut" "URL" "${APPURL}"
    WriteIniStr "$INSTDIR\${APPNAME}.url" "InternetShortcut" "IconFile" "$INSTDIR\flixi.ico"
    WriteIniStr "$INSTDIR\${APPNAME}.url" "InternetShortcut" "IconIndex" "0"
    CreateShortCut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${APPNAME}.url" "" "$INSTDIR\flixi.ico" 0
    CreateDirectory "$SMPROGRAMS\${APPNAME}"
    CreateShortCut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\${APPNAME}.url" "" "$INSTDIR\flixi.ico" 0
  ${EndIf}

  WriteUninstaller "$INSTDIR\Desinstaller.exe"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\flixi.ico"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "Flixi Wassali"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "1.1.0"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Desinstaller.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\${APPNAME}.lnk"
  Delete "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk"
  RMDir "$SMPROGRAMS\${APPNAME}"
  Delete "$INSTDIR\flixi.ico"
  Delete "$INSTDIR\Lancer.cmd"
  Delete "$INSTDIR\${APPNAME}.url"
  Delete "$INSTDIR\Desinstaller.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
SectionEnd
