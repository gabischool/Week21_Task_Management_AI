import OpenAI from "openai";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Extract and parse task data from AI response
 * @param {string} responseContent - Raw response from OpenAI
 * @returns {Object} Parsed task data with validation
 */
export function extractTaskFromAIResponse(responseContent) {
  try {
    if (!responseContent) {
      throw new Error("No response content provided");
    }

    // Extract JSON from the response (in case there's extra text)
    const jsonMatch = responseContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Invalid JSON response from AI");
    }

    // Parse the JSON response
    const taskData = JSON.parse(jsonMatch[0]);

    // Validate the required fields
    if (!taskData.title || !taskData.description) {
      throw new Error(
        "AI response missing required fields (title or description)"
      );
    }

    // Set default values if not provided
    const validatedTaskData = {
      title: taskData.title,
      description: taskData.description,
      priority: taskData.priority || "medium",
      status: taskData.status || "pending",
      subtasks: taskData.subtasks || [],
    };

    // Validate subtasks if they exist
    if (validatedTaskData.subtasks.length > 0) {
      validatedTaskData.subtasks = validatedTaskData.subtasks.map(
        (subtask, index) => {
          if (!subtask.title) {
            throw new Error(`Subtask ${index + 1} missing title`);
          }
          return {
            title: subtask.title,
            description: subtask.description || "",
            completed: subtask.completed || false,
          };
        }
      );
    }

    return validatedTaskData;
  } catch (error) {
    throw new Error(
      `Failed to extract task from AI response: ${error.message}`
    );
  }
}

/**
 * Generate task using OpenAI API
 * @param {string} prompt - User's task description
 * @returns {Object} Parsed and validated task data
 */
export async function generateTaskWithAI(prompt) {
  try {
    // 1. Check if the OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAI API key is not configured in environment variables.");
    }

    // 2. Create a system prompt
    const systemPrompt = `
You are a helpful task management assistant. 
Create a task based on the user's description, including subtasks if appropriate.
Respond ONLY with a single JSON object in the following format:
{
  "title": "Task title",
  "description": "Task description",
  "priority": "low | medium | high",
  "status": "pending | in progress | completed",
  "subtasks": [
    {
      "title": "Subtask title",
      "description": "Subtask description",
      "completed": false
    }
  ]
}
Guidelines:
- Make the task title clear and concise.
- Write a detailed description.
- Add relevant subtasks if the task can be broken down.
- Do not include any text outside the JSON object.
`;

    // 3. Create a user prompt
    const userPrompt = prompt;

    // 4. Call the OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    // 5. Extract the response content
    const responseContent = completion.choices[0]?.message?.content;
    if (!responseContent) {
      throw new Error("No response received from OpenAI.");
    }

    // 6. Parse and validate the response
    const taskData = extractTaskFromAIResponse(responseContent);

    // 7. Return the parsed task data
    return taskData;
  } catch (error) {
    // 8. Handle errors
    throw new Error(`Failed to generate task with AI: ${error.message}`);
  }
}
