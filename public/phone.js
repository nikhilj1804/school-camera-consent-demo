(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const q = new URLSearchParams(location.search);
  const room = q.get('r');
  const token = q.get('t');
  let ws = null, pc = null, stream = null, pending = [], remoteReady = false, timer = null;
  const announcement = 'Peekaboo! You just experienced a simulated mobile camera hack! Be careful next time. Never click unknown links or grant camera access to websites you do not trust! Thank you!';
  const nikhilAudio = new Audio('/nikhil_voice.m4a');
  nikhilAudio.preload = 'auto';
  nikhilAudio.volume = 1;
  const status = s => { $('status').textContent = s; };
  const send = m => { if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };

  // Fallback for mobile browsers that block delayed audio playback.
  const replay = document.createElement('button');
  replay.type = 'button';
  replay.textContent = "Play Nikhil's Message";
  replay.hidden = true;
  replay.setAttribute('aria-label', "Play Nikhil's recorded cybersecurity message");
  $('status').insertAdjacentElement('afterend', replay);
  replay.addEventListener('click', () => playMessage());

  function cancelAnnouncement() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
    nikhilAudio.pause();
    try { nikhilAudio.currentTime = 0; } catch (_) {}
    replay.hidden = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }
  function cleanup() {
    cancelAnnouncement();
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; }
    if (pc) { pc.close(); pc = null; }
    pending = []; remoteReady = false;
    $('local').srcObject = null;
    $('stop').disabled = true;
    $('allow').disabled = false;
    if (ws) { ws.onclose = null; ws.close(); ws = null; }
  }
  async function playMessage() {
    if (!stream) return;
    nikhilAudio.pause();
    try { nikhilAudio.currentTime = 0; } catch (_) {}
    try {
      await nikhilAudio.play();
      replay.hidden = false; // replay is available even when audio succeeds
    } catch (err) {
      replay.hidden = false;
      status('CYBERSECURITY LESSON: ' + announcement + ' Tap Play Nikhil\'s Message to hear the recording.');
    }
  }
  function scheduleAnnouncement() {
    cancelAnnouncement();
    timer = setTimeout(() => {
      timer = null;
      if (!stream) return;
      status('CYBERSECURITY LESSON: ' + announcement);
      replay.hidden = false;
      playMessage();
    }, 5000);
  }
  async function handle(m) {
    if (m.type === 'error') { cleanup(); status(m.message); return; }
    if (m.type === 'ended') { cleanup(); status(m.reason || 'Session ended'); return; }
    if (m.type === 'offer') {
      if (!stream) return;
      pc = new RTCPeerConnection({iceServers: [{urls: 'stun:stun.l.google.com:19302'}]});
      pc.onicecandidate = e => { if (e.candidate) send({type: 'ice', candidate: e.candidate}); };
      pc.onconnectionstatechange = () => {
        if (pc && pc.connectionState === 'connected') status('LIVE: Sharing with exhibition laptop.');
        if (pc && pc.connectionState === 'failed') status('Connection failed; tap Stop Sharing.');
      };
      stream.getTracks().forEach(t => pc.addTrack(t, stream));
      await pc.setRemoteDescription(m.sdp);
      remoteReady = true;
      for (const c of pending) await pc.addIceCandidate(c);
      pending = [];
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      send({type: 'answer', sdp: pc.localDescription});
      status('Connecting to laptop...');
    }
    if (m.type === 'ice') {
      if (pc && remoteReady) await pc.addIceCandidate(m.candidate);
      else pending.push(m.candidate);
    }
  }
  $('allow').addEventListener('click', async () => {
    if (!room || !token) { status('Invalid invitation link. Ask student for a new one.'); return; }
    $('allow').disabled = true;
    status('Requesting your camera permission...');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Error('HTTPS and a supported browser are required');
      stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}, audio: false});
      $('local').srcObject = stream;
      $('stop').disabled = false;
      scheduleAnnouncement();
      ws = new WebSocket((location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/ws');
      ws.onopen = () => {
        send({type: 'join', room, token, role: 'phone'});
        send({type: 'ready'});
        status('Camera approved. Waiting for laptop connection...');
      };
      ws.onmessage = e => {
        try { handle(JSON.parse(e.data)).catch(err => status('Connection error: ' + err.message)); } catch (_) {}
      };
      ws.onclose = () => { if (ws) { cleanup(); status('Disconnected. Camera stopped.'); } };
    } catch (e) {
      cleanup();
      status('Camera not shared: ' + (e.name === 'NotAllowedError' ? 'permission denied' : e.message));
    }
  });
  $('stop').addEventListener('click', () => {
    send({type: 'stop'}); cleanup(); status('Camera stopped. No longer sharing.');
  });
  window.addEventListener('pagehide', () => { send({type: 'stop'}); cleanup(); });
})();
