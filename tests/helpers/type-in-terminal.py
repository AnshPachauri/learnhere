import json
import os
import pty
import select
import sys
import time

LIMIT_SECONDS = 15

command, steps = json.loads(sys.argv[1]), json.loads(sys.argv[2])
child, screen = pty.fork()
if child == 0:
    os.execvp(command[0], command)

shown = b""
unread_from = 0
deadline = time.monotonic() + LIMIT_SECONDS
while True:
    if time.monotonic() > deadline:
        os.kill(child, 9)
        shown += b"\n[stopped: the time limit was reached]\n"
        break
    if not select.select([screen], [], [], 0.2)[0]:
        continue
    try:
        chunk = os.read(screen, 4096)
    except OSError:
        chunk = b""
    if not chunk:
        break
    shown += chunk
    if steps and steps[0]["after"].encode() in shown[unread_from:]:
        os.write(screen, (steps.pop(0)["type"] + "\r").encode())
        unread_from = len(shown)

status = os.waitpid(child, 0)[1]
sys.stdout.buffer.write(shown)
sys.exit(1 if os.WIFSIGNALED(status) else os.WEXITSTATUS(status))
