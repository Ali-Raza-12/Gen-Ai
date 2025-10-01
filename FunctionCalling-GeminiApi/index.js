import { GoogleGenAI, Type } from "@google/genai";
import readlineSync from "readline-sync";
import "dotenv/config";

const ai = new GoogleGenAI({
  apikey: process.env.GEMINI_API_KEY,
});

const sum = (args) => {
  const { Number1, Number2 } = args;
  return Number1 + Number2;
};

const sumFunctionDeclaration = {
  name: "addition_of_numbers",
  description: "Gets the sum of two given numbers",
  parameters: {
    type: Type.OBJECT,
    properties: {
      Number1: {
        type: Type.NUMBER,
        description: "First Number for sum",
      },
      Number2: {
        type: Type.NUMBER,
        description: "Second Number for sum",
      },
    },
    required: ["Number1", "Number2"],
  },
};

const primeNumber = (args) => {
  const { number } = args;

  if (number < 2) {
    return false;
  } else {
    for (let i = 2; i <= Math.sqrt(number); i++) {
      if (number % i == 0) {
        return false;
      }
    }
  }

  return true;
};

const primeFunctionDeclaration = {
  name: "prime_number",
  description: "Find the number is prime number or not",
  parameters: {
    type: Type.OBJECT,
    properties: {
      number: {
        type: Type.NUMBER,
        description: "Number that we need to analyze prime or not prime",
      },
    },
  },
  required: ["number"],
};

const functionRouter = {
  addition_of_numbers: sum,
  prime_number: primeNumber,
};

async function main() {
  const question = readlineSync.question("Question: ");

  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: question,
    config: {
      tools: [
        {
          functionDeclarations: [
            primeFunctionDeclaration,
            sumFunctionDeclaration,
          ],
        },
      ],
    },
  });

  if (response.functionCalls && response.functionCalls.length > 0) {
    const functionResults = [];

    for (let i = 0; i < response.functionCalls.length; i++) {
      const functionCall = response.functionCalls[i];

      const result = functionRouter[functionCall.name](functionCall.args);

      functionResults.push({
        name: functionCall.name,
        args: functionCall.args,
        result: result,
      });
    }

    const functionSummary = functionResults
      .map(
        (fn) =>
          `- ${fn.name} with arguments ${JSON.stringify(fn.args)} returned: ${
            fn.result
          }`
      )
      .join("\n");

    const followUp = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `The user asked: "${question}". The following functions were executed:${functionSummary} Provide a comprehensive natural language answer that incorporates all the results.`,
    });

    console.log("\n🤖 AI:", followUp.text);
  } else {
    console.log("\nAI:", response.text);
  }
}

main();
