"""Low-overhead render telemetry; exits when the named Blender process exits."""
import csv
import datetime
import json
from pathlib import Path
import subprocess
import time
import ctypes
import sys

class Memory(ctypes.Structure):
    _fields_=[('length',ctypes.c_ulong),('load',ctypes.c_ulong),
              *[(key,ctypes.c_ulonglong) for key in ['total','available','page_total','page_available','virtual_total','virtual_available','extended']]]

pid=int(sys.argv[1])
root=Path(__file__).resolve().parents[2]
log=root/'work/portrait/mobile720-telemetry.jsonl'
kernel=ctypes.windll.kernel32
kernel.OpenProcess.restype=ctypes.c_void_p
kernel.WaitForSingleObject.argtypes=[ctypes.c_void_p,ctypes.c_ulong]
kernel.CloseHandle.argtypes=[ctypes.c_void_p]
handle=kernel.OpenProcess(0x00100000,False,pid)
if not handle:
    raise RuntimeError('Render process unavailable')
try:
    while kernel.WaitForSingleObject(handle,0)==258:
        mem=Memory()
        mem.length=ctypes.sizeof(mem)
        kernel.GlobalMemoryStatusEx(ctypes.byref(mem))
        result=subprocess.run(['nvidia-smi','--query-gpu=memory.used,utilization.gpu,temperature.gpu,power.draw','--format=csv,noheader,nounits'],capture_output=True,text=True)
        gpu=next(csv.reader([result.stdout.strip()])) if result.returncode==0 else []
        frame_count=len(list((root/'blender/portrait/mobile720').glob('[0-9][0-9][0-9].png')))
        row=dict(time=datetime.datetime.now().astimezone().isoformat(),frames=frame_count,
                 system_available_mib=round(mem.available/1048576),system_total_mib=round(mem.total/1048576),gpu=gpu)
        with log.open('a') as out:
            out.write(json.dumps(row)+'\n')
        time.sleep(10)
finally:
    kernel.CloseHandle(handle)
