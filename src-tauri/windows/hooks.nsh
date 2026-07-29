; KepNotion NSIS hooks — limpa dados locais no uninstall.

!macro NSIS_HOOK_POSTUNINSTALL
  SetShellVarContext current

  RmDir /r "$APPDATA\com.kepnotion.app"
  RmDir /r "$LOCALAPPDATA\com.kepnotion.app"
  RmDir /r "$APPDATA\KepNotion"
  RmDir /r "$LOCALAPPDATA\KepNotion"
  RmDir /r "$APPDATA\kepnotions"
  RmDir /r "$LOCALAPPDATA\kepnotions"
!macroend
