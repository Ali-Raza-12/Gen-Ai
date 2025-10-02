import { GoogleGenAI } from "@google/genai";
import readlineSync from "readline-sync";
import "dotenv/config";
import { exec } from "child_process";
import { promisify } from "util";
import os from "os";
import fs from "fs/promises";

const platform = os.platform();
const asyncExec = promisify(exec);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const History = [];

// -------------------- TOOLS -------------------- //
async function executeCommand({ command }) {
  try {
    const { stdout, stderr } = await asyncExec(command);
    if (stderr) return `Error: ${stderr}`;
    return `Success: ${stdout || "ok"} || Task executed completely`;
  } catch (error) {
    return `Error: ${error}`;
  }
}

async function writeFileTool({ path, content }) {
  try {
    await fs.writeFile(path, content, "utf-8");
    return `File written successfully: ${path}`;
  } catch (error) {
    return `Error writing file: ${error.message}`;
  }
}

const availableTools = {
  executeCommand,
  writeFile: writeFileTool,
};

// -------------------- DECLARATIONS -------------------- //
const executeCommandDeclaration = {
  name: "executeCommand",
  description:
    "Execute a single terminal/shell command. For example: mkdir calculator, touch calculator/index.html",
  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "A single shell command. Example: mkdir calculator",
      },
    },
    required: ["command"],
  },
};

const writeFileDeclaration = {
  name: "writeFile",
  description: "Write content into a file (HTML, CSS, or JS).",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "The file path to write (e.g. calculator/index.html)",
      },
      content: {
        type: "string",
        description: "The full file content to write",
      },
    },
    required: ["path", "content"],
  },
};

// -------------------- MAIN LOOP -------------------- //
async function main() {
  const question = readlineSync.question("Question: ");

  History.push({
    role: "user",
    parts: [{ text: question }],
  });

  while (true) {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: History,
      config: {
        systemInstruction: `You are a website builder expert. You have to create the frontend of the website by analyzing the user input. You have access to a tool which can run and execute any shell or terminal command.

                Current user operating system is: ${platform}

                You must give commands according to the operating system, but note that for file creation and writing, we assume the user has a Unix-like shell (like Git Bash) on Windows. If the user is on Windows, use Unix-style commands that are compatible with Git Bash.

                Steps:

                1. Analyze the user query to see what type of website they want to build.
                2. Create a project folder with a meaningful name (use 'mkdir').
                3. Inside the folder, create the following files:
                    - index.html
                    - style.css
                    - script.js
                  Use the 'touch' command to create these files.

                4. Write the code for each file.

                For writing the code, use the following method:

                  For each file (index.html, style.css, script.js), use a here document to write the content:

                  Example for index.html:

                Repeat for style.css and script.js.

                You must generate the commands one by one, and wait for the tool to execute each one before generating the next.

                Note: The tool can only run one command at a time.

                You must generate the commands in the following order:

                  Step 1: Create the project folder.
                  Step 2: Create index.html, style.css, script.js (each with a separate command).
                  Step 3: Write the content for index.html, then style.css, then script.js.

                You must generate the exact commands for the user's operating system, but if the user is on Windows, assume they are using Git Bash and use the same Unix commands.

                If the user is on Windows and the command fails, you can try alternative methods.

                However, note that the tool will return the output of the command, so you can adjust if there's an error.

                Let's get started.`,
        tools: [
          {
            functionDeclarations: [
              executeCommandDeclaration,
              writeFileDeclaration,
            ],
          },
        ],
      },
    });

    // Check if model wants to call a tool
    const functionCalls = response.functionCalls ?? [];
    if (functionCalls.length > 0) {
      const call = functionCalls[0];

      let rawArgs = call.arguments ?? call.args ?? {};
      if (typeof rawArgs === "string") {
        try {
          rawArgs = JSON.parse(rawArgs);
        } catch {
          rawArgs = {};
        }
      }

      const tool = availableTools[call.name];
      if (!tool) {
        console.log("❌ Unknown tool requested:", call.name);
        break;
      }

      // Execute tool
      const result = await tool(rawArgs);

      // Update history
      History.push({ role: "model", parts: [{ functionCall: call }] });
      History.push({
        role: "function",
        parts: [
          { functionResponse: { name: call.name, response: { result } } },
        ],
      });

      console.log(`🔧 Tool executed: ${call.name}`);
      console.log(`➡ Args:`, rawArgs);
      console.log(`✅ Result:`, result);
    } else {
      // No function call, just text
      console.log("\n🤖 AI:", response.text);
      History.push({ role: "model", parts: [{ text: response.text }] });
      break;
    }
  }
}

main();
