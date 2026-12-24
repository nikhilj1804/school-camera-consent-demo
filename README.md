# School Exhibition: Consent-Based Live Mobile Camera Demo

## What happens
Laptop: enter a **fictional** number and click Simulate Hack & Create QR. The number is discarded locally. Visitor scans QR, reads the consent notice, taps Start Camera Sharing and approves the phone's browser permission. A WebRTC video feed appears on laptop. Either participant can stop. This is NOT phone-number hacking.

## Deploy to Render (HTTPS required)
1. Create a GitHub repository, e.g. `school-camera-consent-demo` (with adult supervision where appropriate).
2. Upload **all** project files and the `public` folder, keeping the structure intact. Do not upload actual visitor data.
3. On https://dashboard.render.com select **New > Web Service**, connect the repository.
4. Runtime: **Node**. Build command: `npm install`. Start command: `npm start`. Choose a plan and deploy.
5. Open the resulting `https://...onrender.com` URL on the **laptop**. It serves the dashboard.
6. Use a visitor's phone to scan the displayed QR. The phone will open the same HTTPS service's `/phone.html` page.
7. The visitor explicitly taps Start Camera Sharing and grants camera permission. Watch the laptop preview; stop from either device.

Render web services support WebSockets. Free services can sleep when idle; open the site before the exhibition. Network restrictions may prevent WebRTC peer-to-peer connections. This demo uses a public STUN server but **no TURN relay**, so video is not guaranteed across all mobile networks. Try both devices on the same reliable Wi-Fi first. For robust public deployment, add an authenticated TURN relay (e.g. coturn/Twilio Network Traversal) and configure ICE credentials securely.

## Local laptop test (no phone)
Install Node.js 18+; in this folder run `npm install` then `npm start`. Open http://localhost:10000 in laptop browser. You can test with a second browser tab as the visitor. Phone camera access requires HTTPS; do not use plain HTTP LAN IP addresses.

## Privacy / limitations
- No phone numbers are transmitted or stored; a sample number is only theatrical.
- The QR is a temporary bearer link, so don't share it beyond the consenting visitor. Each session expires after 10 minutes.
- Camera access requires visitor's explicit click and browser permission. No audio requested.
- Server only relays connection metadata (WebRTC signaling); media is sent peer-to-peer if connection succeeds. No recording code.
- A public school deployment should be supervised; this is a demonstration prototype, not a security-audited production service. Avoid filming bystanders without permission.
- Stop sharing when the visitor leaves. Close browser tabs between demonstrations.

## Student presentation (about 90 seconds)
"Welcome to our Mobile Camera Security exhibit! People sometimes believe that entering someone's mobile number can immediately hack their camera. That is not normally possible. I'll type a sample number and run our simulated scan. Notice it gives us a QR code, not access to a camera. Our volunteer scans the QR code, reads the consent notice, and decides whether to share their camera. Only after they tap Start Camera Sharing and approve the browser permission does a live preview appear on this laptop. This uses WebRTC, a technology for live browser communication. The volunteer can stop at any time. Our lesson is to review app permissions and never trust suspicious links. Thank you!"

## Judge questions
Q: Does the phone number unlock the camera? A: No; it is a simulation only.
Q: What technology shows the live feed? A: Browser getUserMedia + WebRTC; WebSockets exchange connection metadata.
Q: Can the visitor stop? A: Yes, Stop Sharing or close the tab.
Q: Why might it fail? A: Browser permission, HTTPS, network firewalls, or lack of a TURN relay.

Sources:
- https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia
- https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection
- https://render.com/docs/websocket
- https://render.com/docs/deploy-node-express-app
