/*
Created by Eromonsele Iyoha
in TypeScript
on 11/25/2026
*/

// Import Amplify function and secret configuration
import { defineFunction, secret } from "@aws-amplify/backend";

// Define the AI Assistant Lambda function
export const aiAssistant = defineFunction({
    name: "ai-assistant",
    entry: "./handler.ts",
    timeoutSeconds: 30,

    // Provide secure access to the OpenAI API key
    environment: {
        OPENAI_API_KEY: secret("OPENAI_API_KEY")
    }
});
