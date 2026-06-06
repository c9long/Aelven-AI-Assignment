# Aelven AI Assignment - Christopher Long

This markdown will serve as a blurb describing what I've built for the Aelven AI assignment. Below contains information about my development process, architectural choices, and challenges faced.

This app is meant to be a hands-free, voice activated PC use assistant, akin to "Jarvis" from Iron Man. It has very limited and primitive functions (it can only move the mouse, take a screenshot, or open applications), but has potential to expand to many more. My intent was to create an audio input feature, with which the user would be able to query the application with its requests. The locally running LLM would categorize the user's request within hard-coded intents, and those intents would smartly execute the user's request.

This is discussed further in [process](#process), but major missing features include a "routine" functionality to execute multiple commands in sequence, speech-to-text (STT), and queuing multiple actions, similar to how a coding agent will generate a plan, then attempt to execute its steps 1 by 1.

## How to Run

First, download and run Ollama.

1. Go to [Download Ollama](https://ollama.com/download/).
2. Open Powershell
3. Run `ollama run gemma4:12b` in shell

Locally

1. Clone this repo
2. Run `npm install` in your terminal
3. Run `npm start` in your terminal

Compile your own binary

1. Clone this repo
2. Run `npm install` in your terminal
3. Run `npm run make` in your terminal
4. Find the setup exe in `out\make\squirrel.windows\x64\aelven-ai-agent-1.0.0 Setup.exe`

Download Release

1. Navigate to [releases](https://github.com/c9long/Aelven-AI-Assignment/releases)
2. Download the latest release executable
3. Run the exe file

Available Features

1. Tell the agent to move the mouse — hardcoded to move to 500, 500
2. Tell the agent to take a screenshot — takes a screenshot and saves to clipboard
3. Tell the agent to open an application — opens most installed applications according to a fuzzy matching algorithm

## Process

I code primarily in VSCode and develop on Windows or Linux (I do not own a Mac). I began by asking Gemini what it thought the best tech stack would be to use for this task. It recommended electron, Vite, and NodeJS for the backend. It also guided me through setting up Ollama; this was pretty simple. Working in tandem with my Co-Pilot Agent, I tried to update some of Gemini's outdated instructions. This was ultimately fruitless and I scrapped the first attempt.

On the second attempt I already had a frontend library I was determined to use, and decided to drop my Agent, since the token consumption rate was disproportionately high (see [challenges faced](#challenges-faced) for details). I used Gemini chat instead. Having restarted the app and successfully generated a skeleton UI, I wanted to ensure the app could do more than move the mouse to a fixed point or read the screen. I first asked Gemini how I could leverage screenshot-desktop to capture a screenshot and save it to clipboard when asked to by the user. Then I decided to step it up to opening applications.

Now that I have a reliable way to open applications, my next step is to allow the user to create "routines." These will be blocks of hard-coded commands, that can execute in sequence, one after another, to simulate a common routine.

Some additional commands I would add

- Close an app (do nothing if not open; close all running instances if multiple i.e. chrome)
- Check for Windows updates
- sfc scannow to check device health
- shutdown, restart, hibernate, etc.
- STT/"hands-free" mode
- "Routines" of chained actions the user can configure to perform repetitive tasks

## Frontend

Uses components from [Blazity/shadcn-chatbot-kit](https://github.com/Blazity/shadcn-chatbot-kit).

## Backend

NodeJS backend. Local Ollama LLM API.

## Challenges Faced

Due to GitHub for Education's new token counting policy, my LLM Agent's tokens were being used up at 10X the normal expected rate. As such, I avoided using my Co-Pilot agent and tried my best to use Google Gemini Chat.

The first major challenge I faced was with respect to the frontend. I wanted to pull some open-source components because I didn't want to get bogged down trying to create something original. I found an existing library with chatbot components that used shadcn, and asked Gemini how I could pull some of its components (primarily made for NextJS web dev) into an Electron prototype. This involved having to restart the entire app, as the skeleton I had made up to that point included assumptions Gemini was making, including that the app would be in JS and not TS.

Using cmd exec on Windows can only open a handful of system applications, and often gets lost with fuzzy-matching common names (i.e. edge = msedge, whereas google chrome = chrome). It completely fails when requested to open third party apps, such as League of Legends. To solve this, I asked Gemini for a series of powershell commands that could fetch all start menu apps and their file paths, store those in a dictionary, and when asked to open an application, could instead leverage electron's shell.openPath() to reliably open any third party app.

## Limitations

Due to the use of Powershell commands, this application will only run in its full capacity on Windows operating systems.
