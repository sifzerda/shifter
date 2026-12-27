# Shifter: File Conversion and PDF Editing

## Releases

Version 0.1.0 is available for [download](https://github.com/sifzerda/shifter/releases/latest)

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

A downloadable desktop app for file conversion + PDF editing. Handles audio, video, image, document, and PDF files. Edits PDF files. Uses OCR to extract text from scanned documents.

A serverless desktop app built with Electron, packaged for Windows.

> Frontend UI: React, Vite, Tailwind, Zustand for state management, and dnd-kit for drag and drop.
> Electron + node. 
> File conversion and editing packages: sharp, ffmpeg-static, pdf-lib, mammoth, docx and turndown and  @signpdf.

### Features:

1.1 Supported file types:

-  Images: png, jpeg, webP, gif, tiff, tif, svg, jpg, avif
-  Audio: mp3, wav, flac, aac, ogg, m4a, wma, aiff, aif
-  Video: mp4, webm, avi, mov, mkv, mpeg, mpg, wmv
-  Documents: pdf, docx

1.2 Extras:

-  Pause and Cancel active conversion
-  Use FFprobe engine to get file settings and enable preservation of them
-  intelligent audio stream copying, allowing compatible conversions such as AAC to M4A to avoid re-encoding entirely, preserve the original encoded audio quality
-  OCR for reading docx content
-  Signing PDFs

## Badges

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](https://opensource.org/licenses/Apache-2.0)

![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?style=for-the-badge&logo=javascript&logoColor=%23F7DF1E) ![GitHub](https://img.shields.io/badge/github-%23121011.svg?style=for-the-badge&logo=github&logoColor=white) ![HTML5](https://img.shields.io/badge/html5-%23E34F26.svg?style=for-the-badge&logo=html5&logoColor=white) ![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white) ![ESLint](https://img.shields.io/badge/ESLint-4B3263?style=for-the-badge&logo=eslint&logoColor=white) ![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white) ![Vercel](https://img.shields.io/badge/vercel-%23000000.svg?style=for-the-badge&logo=vercel&logoColor=white) ![Zustand](https://img.shields.io/badge/zustand-%234A4A4A.svg?style=for-the-badge&logo=zustand&logoColor=white) ![FFmpeg](https://img.shields.io/badge/FFmpeg-007808.svg?style=for-the-badge&logo=FFmpeg&logoColor=white) ![Electron](https://img.shields.io/badge/Electron-47848F.svg?style=for-the-badge&logo=Electron&logoColor=white) ![Jest](https://img.shields.io/badge/jest-%23C21325.svg?style=for-the-badge&logo=jest&logoColor=white) ![Sharp](https://img.shields.io/badge/sharp-99CC00.svg?style=for-the-badge&logo=sharp&logoColor=white)

## Visuals

![pic1](https://github.com/user-attachments/assets/c7f0c7c7-f2d4-42d3-b079-59abc91f6e7c)
![pic2](https://github.com/user-attachments/assets/fde01998-54c2-4676-912d-87d0738fb305)
![pic4](https://github.com/user-attachments/assets/8bef2a84-29fb-4360-b9a9-2029b455d73a)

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

This project is complete. 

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

```bash
## push to feature branch and pull to main
git add -A
git commit -m “updated project README file”
git pull origin main
git push origin feature/project-README
git add .
git commit -m "docs: WRITE NOTE DETAILING WHAT UPDATE IS"

## Fast Save and Send Commit message is current date/time:

```bash
git add .
git commit -m "Latest update ($(Get-Date -Format 'yyyy-MM-dd HH:mm'))"
git push
```

open files can be exported in '.shifter' project format to import at a later time and resume editing. Shifter file format uses JSON with embedded binary data encoded as Base64.