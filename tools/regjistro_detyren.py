"""Regjistron (ose përditëson) në Windows Task Scheduler detyrën "FjalaEShenjte_AutoSync":
   çdo orë (në :00) + sa herë hyn në kompjuter (pak pas ndezjes),
   në sfond me pythonw.exe (pa dritare të zezë CMD). Nëse kompjuteri ishte i fikur në orën e caktuar,
   detyra nis sapo të ndizet.
Përdorimi:  py -X utf8 tools\\regjistro_detyren.py"""
import os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME = "FjalaEShenjte_AutoSync"
PYW = os.path.join(os.path.dirname(sys.executable), "pythonw.exe")
SCRIPT = os.path.join(ROOT, "tools", "auto_sinkronizo.py")
USER = os.environ.get("USERDOMAIN", "") + "\\" + os.environ.get("USERNAME", "")

# çdo orë: nis në 00:00 dhe përsëritet çdo 1 orë gjatë gjithë ditës (hapat me Apify i kufizon vetë skripti)
cal = """
    <CalendarTrigger>
      <Repetition><Interval>PT1H</Interval><Duration>P1D</Duration><StopAtDurationEnd>false</StopAtDurationEnd></Repetition>
      <StartBoundary>2026-01-01T00:00:00</StartBoundary>
      <Enabled>true</Enabled>
      <ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay>
    </CalendarTrigger>"""
xml = f"""<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Description>Fjala e Shenjtë: ikonat e reja → Sinaksari → GitHub Pages (në sfond, pa dritare)</Description>
  </RegistrationInfo>
  <Triggers>{cal}
    <LogonTrigger>
      <Enabled>true</Enabled>
      <UserId>{USER}</UserId>
      <Delay>PT2M</Delay>
    </LogonTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <UserId>{USER}</UserId>
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>LeastPrivilege</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <StartWhenAvailable>true</StartWhenAvailable>
    <RunOnlyIfNetworkAvailable>false</RunOnlyIfNetworkAvailable>
    <IdleSettings><StopOnIdleEnd>false</StopOnIdleEnd><RestartOnIdle>false</RestartOnIdle></IdleSettings>
    <AllowStartOnDemand>true</AllowStartOnDemand>
    <Enabled>true</Enabled>
    <Hidden>false</Hidden>
    <ExecutionTimeLimit>PT50M</ExecutionTimeLimit>
    <Priority>7</Priority>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>{PYW}</Command>
      <Arguments>-X utf8 "{SCRIPT}"</Arguments>
      <WorkingDirectory>{ROOT}</WorkingDirectory>
    </Exec>
  </Actions>
</Task>
"""
tmp = os.path.join(tempfile.gettempdir(), "fjala_task.xml")
with open(tmp, "w", encoding="utf-16") as f:
    f.write(xml)
r = subprocess.run(["schtasks", "/Create", "/TN", NAME, "/XML", tmp, "/F"], capture_output=True, text=True)
print((r.stdout or r.stderr).strip())
sys.exit(r.returncode)
