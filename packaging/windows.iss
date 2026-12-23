#ifndef AppVersion
  #define AppVersion "0.1.0"
#endif
#ifndef PackageDirectory
  #define PackageDirectory "..\artifacts\pqrs-monitor-windows-amd64"
#endif

[Setup]
AppId={{8D503B82-1AD6-4F01-891F-342B28AB96DE}
AppName=PQRS Monitor
AppVersion={#AppVersion}
DefaultDirName={localappdata}\Programs\PQRS Monitor
DefaultGroupName=PQRS Monitor
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
#ifndef ArtifactDirectory
  #define ArtifactDirectory "..\artifacts"
#endif
OutputDir={#ArtifactDirectory}
OutputBaseFilename=pqrs-monitor-setup
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\pqrs-monitor.exe
CloseApplications=yes

[Languages]
Name: "spanish"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "Crear acceso directo en el escritorio"; Flags: unchecked
Name: "startup"; Description: "Iniciar PQRS Monitor al iniciar sesión"; Flags: unchecked

[Files]
Source: "{#PackageDirectory}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\PQRS Monitor"; Filename: "{app}\pqrs-monitor.exe"; WorkingDir: "{app}"
Name: "{userdesktop}\PQRS Monitor"; Filename: "{app}\pqrs-monitor.exe"; WorkingDir: "{app}"; Tasks: desktopicon
Name: "{userstartup}\PQRS Monitor"; Filename: "{app}\pqrs-monitor.exe"; WorkingDir: "{app}"; Tasks: startup

[Run]
Filename: "{app}\pqrs-monitor.exe"; Description: "Abrir PQRS Monitor"; Flags: nowait postinstall skipifsilent
