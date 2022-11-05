echo off
cls
title Port Forwarding SSH Tunnel
:tunnel
ssh -N -v -o ServerAliveInterval=60 -o ExitOnForwardFailure=yes -p SSH_Port -L 0.0.0.0:Local_Port:127.0.0.1:Remote_Port User@Host
timeout /t 5 /nobreak
goto tunnel
