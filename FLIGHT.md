# Fly with Dilshan

On a Mac with Node.js 22 or 24 LTS, unzip the folder and open Start-Portfolio.command. The first launch installs the locked dependencies and builds the site. It opens a local browser tab. Keep Terminal open while exploring. Stop with Control-C.

For development run `npm ci` and `npm run dev -- --hostname 127.0.0.1`. Rebuild with `npm run build` after editing for the production launcher.

## Controls

Choose **Fly with me**. Drag the character or use the arrow keys or WASD. Up and down scroll through the actual page. Left and right steer. The two arrow buttons move between sections. Use the parachute button to slow down and the play button to tour the page. Press Escape or the close button to leave. You can still use the navigation and links.

The Three.js character uses the face from public/character/explorer-greeting.webp. The head uses a curved portrait texture. No camera or external face service is used. The automatic entrance is skipped with reduced motion or data saving. Interactive flight requires WebGL 2.
