# Shifter: File Converter

## Table of Contents

- [Description](#description)
- [Badges](#badges)
- [Visuals](#visuals)
- [Installation](#installation)
- [Tech](#tech)
- [Support](#support)
- [Contributing](#contributing)
- [Authors and Acknowledgment](#authors-and-acknowledgment)
- [License](#license)
- [Project Status](#project-status)
- [Tasks](#tasks) 

## Description

A downloadable desktop app for file conversion + PDF editing.

### Features:

1.1 Image formats

-  Images: 
-  Audio files:
-  Video files:
-  Documents:
-  D
-  E
-  F

1.2 Extras:

-  A
-  B
-  Use FFprobe engine to get file settings and enable preservation of them
-  intelligent audio stream copying, allowing compatible conversions such as AAC to M4A to avoid re-encoding entirely, preserve the original encoded audio quality
-  E
-  F

1.3 Security:

-  A
-  B
-  C
-  D
-  E
-  F

## Badges

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT) 

![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E) ![GitHub](https://img.shields.io/badge/github-%23121011.svg?style=for-the-badge&logo=github&logoColor=white) ![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white) ![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white) ![ESLint](https://img.shields.io/badge/ESLint-4B3263?style=for-the-badge&logo=eslint&logoColor=white) ![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white) ![Vercel](https://img.shields.io/badge/vercel-%23000000.svg?style=for-the-badge&logo=vercel&logoColor=white) 

![Zustand](https://img.shields.io/badge/zustand-%234A4A4A.svg?style=for-the-badge&logo=zustand&logoColor=white)


 

 ![Jest](https://img.shields.io/badge/jest-%23C21325.svg?style=for-the-badge&logo=jest&logoColor=white) 
 
 

## Visuals

This app has been deployed to Vercel. Visit the site: [Zustand e-Store](https://nx-msg.vercel.app/)

![pic1](...)
![pic2](...)
![pic4](...)

## Installation

```bash
npm install
```

## Tech

- [React](https://reactjs.org/)
- [Electron](https://www.electronjs.org/)
- [Vite](https://vitejs.dev/)
- [TailwindCSS](https://tailwindcss.com/)
- [Zustand](https://github.com/pmndrs/zustand)
- [Sharp](https://sharp.pixelplumbing.com/)
- [FFmpeg](https://ffmpeg.org/)
- [FFprobe](https://www.ffmpeg.org/ffprobe.html)
- [LibreOffice](https://www.libreoffice.org/)
- [Pandoc](https://pandoc.org/)
- [Poppler](https://poppler.freedesktop.org/)
- [PDF-lib](https://pdf-lib.js.org/)
- [Yaml](https://yaml.org/)
- [Jest](https://jestjs.io/)

- [pdfjs-dist](https://github.com/mozilla/pdf.js)
- [pdf-parse](https://github.com/pdf-parse/pdf-parse)

- [mammoth](https://github.com/danielwe/pdf-to-html)
- [marked](https://github.com/markedjs/marked)
- [turndown](https://github.com/turnjs/turndown)
- [tesseract.js](https://github.com/naptha/tesseract.js)
- [napi-rs/canvas](https://github.com/napi-rs/canvas)
- [sanitize-html](https://github.com/punkave/sanitize-html)

- [react-rnd](https://github.com/bokuweb/react-rnd)
- [dnd-kit](https://github.com/clauderic/dnd-kit)
- [signature_pad](https://github.com/szimek/signature_pad)
- [signpdf](https://github.com/okonet/signpdf)
- []
- []
- []
- []
- []

- [Knip](https://github.com/okonet/knip)

## Support

For support, users can contact me through my portfolio contact form: [here](https://next-portfolio-sifzerdas-projects.vercel.app/contact)

## Contributing

Any contributions you make are greatly appreciated.

If you have a suggestion that would make this better, please fork the repo and create a pull request. You can also simply open an issue with the tag "enhancement". 
1.	Fork the Project
2.	Create your Feature Branch (git checkout -b feature/NewFeature)
3.	Commit your Changes (git commit -m 'Add some NewFeature')
4.	Push to the Branch (git push origin feature/NewFeature)
5.	Open a Pull Request

## Authors and Acknowledgment

The author acknowledges and credits those who have contributed to this project.

## License

Distributed under the MIT License. See LICENSE.txt for more information.

## Project Status

This project is incomplete and requires further development. 

## Dev

### Testing

```bash
# run one test
npx jest MessageReactions.test --runInBand

# run multiple tests
npx jest MessageBubble.test MessageReactions.test MessageReply.test --runInBand

# run all tests
npx jest --runInBand
```




## State Management

Redux Toolkit
 1. Store with reducers
 2. dispatch(action())
 3. Provider 
 4. Explicit action history
 5. Strong conventions
 6. More boilerplate

 Zustand
 1. Store with actions and state
 2. Direct action calls
 3. No Provider  
 4. Minimal abstraction
 5. Flexible organization
 6. Less boilerplate

Both apps expose the same hooks:

- useCartItems()
- useCartActions()
- useCartReady()

so the components don't need to know which store they are using.

Stripe test card

Card number
4242 4242 4242 4242
 Copy
Expiry

Any future date

CVC

Any 3 digits

payment gateway:

Payment method	Implementation
Credit card	Stripe Checkout
Debit card	Stripe Checkout
Apple Pay	Eligible Stripe Checkout configuration
Google Pay	Eligible Stripe Checkout configuration
PayPal	Hosted checkout and capture
Square	Hosted checkout and webhook
Bank transfer	Local simulation




```bash
npm run dev	Start development server
npm run build	Build production application
npm run db:migrate	Apply database migrations
npm run db:seed	Populate demo products
npm test	Run cart unit tests
npm run lint	Check code quality
```
## Fast Save and Send:

```bash
git add .
git commit -m "Latest update ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))"
git push
```


## Further Development:

Feature	Description
Freehand drawing:	Draw directly on PDF pages
Shapes:	Rectangles, circles, arrows and lines
Whiteout:	Cover existing content visually
Redaction:	Permanently remove sensitive content
Comments:	Sticky-note annotations
Hyperlinks:	Insert clickable links
Watermarks:	Add text or image watermarks
Page numbers:	Automatically number pages
Headers and footers:	Add repeating page content
Stamps:	Approved, confidential, draft and custom stamps
Form creation:	Interactive text fields and checkboxes
Save project:	Retain editable Shifter objects for future editing
OCR	: Recognise text on scanned documents



Bundled custom fonts	Next
Unicode text support	Next
Object rotation	Pending
Reusable signature library	Pending
Editable project saving	Pending
Interactive PDF form fields	Pending
Certificate-based digital signatures	Pending
PDF certification signatures	Pending