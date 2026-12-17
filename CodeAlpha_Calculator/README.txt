CODEALPHA - SCIENTIFIC WEB CALCULATOR
=====================================

Project files
-------------
index.html   Page structure and calculator buttons
style.css    Layout, responsive styles, animated gradient background and transitions
script.js    Calculator input, expression parser, scientific functions, live preview and history

How to run
----------
1. Extract the ZIP file.
2. Open the CodeAlpha_Calculator folder in Visual Studio Code.
3. Open index.html in your browser, or use the Live Server extension.

Calculator features
-------------------
- Addition, subtraction, multiplication and division
- Full expression entry; press = to confirm the calculation
- Live result preview while entering a complete or partially completed expression
- Standard mathematical precedence (BODMAS)
- Pending operator replacement (for example, + changes to - if another operator is selected)
- Scientific functions: sin, cos, tan, square root, log and ln
- DEG / RAD angle mode
- Powers, brackets, percentage, factorial, pi and e
- Keyboard input, Enter, Backspace and Escape support
- Calculation history is saved only after = is pressed
- History remains available after refreshing the page (browser local storage)
- Responsive layout for desktop and mobile screens
- Animated gradient, moving grid, floating particles and intro fold transition

Notes
-----
- Scientific functions accept expressions inside brackets. For example:
  sin(30) in DEG mode returns 0.5.
- The calculator follows normal operator precedence. For example:
  2 + 2 * 2 returns 6.
- The preview updates while typing, but preview values are not added to history.
- The completed expression is added to history only after = is pressed.
- History is stored in this browser on this device. Clearing browser site data may remove it.

Built with HTML5, CSS3 and vanilla JavaScript.
