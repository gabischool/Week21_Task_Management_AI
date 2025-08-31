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
  // TODO: STUDENT TASK - Complete this function to generate tasks using AI
  //
  // Instructions:
  // 1. Check if the OpenAI API key is configured in environment variables
  //    - Use process.env.OPENAI_API_KEY
         const openai = new OpenAI({
           apiKey: process.env.OPENAI_API_KEY,
         });
  //    - Throw an error if not configured
          if (!process.env.OPENAI_API_KEY) {
            throw new Error("OpenAI API key is not configured");
          }
  //
  // 2. Create a system prompt that tells the AI what to do:
  //    - Explain that it's a task management assistant
         const systemPrompt = `
           You are my personal task management assistant. Your role is to help me organize, prioritize, and complete tasks efficiently. Always:

          - Break goals into actionable steps.

          - Assign realistic deadlines and time estimates.

          - Categorize tasks by urgency and importance.

          - Keep a record of ongoing and completed tasks.

          - Check in regularly for progress updates.

           Your responses should be concise, structured, and focus on boosting productivity.
         `;
  //    - Ask it to create a task with subtasks based on the user's description
          const userPrompt = `
          Main Task: Launch Personal Blog

          Subtask 1: Choose a blogging platform (30 min, Deadline: Today)

          Subtask 2: Pick a domain name and purchase it (1 hr, Deadline: Tomorrow)

          Subtask 3: Set up hosting and link domain (1.5 hrs, Deadline: 2 days from now)

          Subtask 4: Select a theme or template (1 hr, Deadline: 3 days from now)

         Subtask 5: Write and publish your first blog post (2 hrs, Deadline: 5 days from now)

         Subtask 6: Share blog on social media (30 min, Deadline: 6 days from now)`

  //    - Specify the JSON format it should respond with
           const responseFormat = `
           {
             "title": "string",
             "description": "string",
             "priority": "low | medium | high",
             "status": "pending | in-progress | completed",
             "subtasks": [
               {
                 "title": "string",
                 "description": "string",
                 "completed": true | false
               }
             ]
           }
           `;

  //    - Include guidelines for creating good tasks and subtasks
            const guidelines = `
           Guidelines for Creating Good Tasks and Subtasks:

           1. Be Specific: Clearly define the task and its objectives.
           2. Make it Actionable: Use action verbs to describe tasks.
           3. Set Deadlines: Assign realistic deadlines for each task.
           4. Break it Down: Divide larger tasks into smaller, manageable subtasks.
           5. Prioritize: Assign priority levels to tasks based on urgency and importance.

           Follow these guidelines to create effective tasks and subtasks.
           `;

  //
  // 3. Create a user prompt that includes the user's task description
  //    - Use the 'prompt' parameter passed to this function
          const fullUserPrompt = `
           ${userPrompt}

           ${responseFormat}

           ${guidelines}
          `;

  //
  // 4. Call the OpenAI API using the openai client:
  //    - Use model: "gpt-3.5-turbo"
  //    - Include both system and user messages
  //    - Set temperature to 0.7 for balanced creativity
  //    - Set max_tokens to 1000
          const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
              { role: "user", content: fullUserPrompt }
            ],
            temperature: 0.7,
            max_tokens: 1000
          });

  // 5. Extract the response content from the API call
  //    - Access completion.choices[0]?.message?.content
  //    - Check if response exists, throw error if not
          const responseContent = completion.choices[0]?.message?.content;
          if (!responseContent) {
            throw new Error("No response from AI");
          }

  // 6. Use the extractTaskFromAIResponse function to parse and validate the response
  //    - This function is already implemented for you
  //    - Pass the responseContent to it
          const taskData = extractTaskFromAIResponse(responseContent);

  // 7. Return the parsed task data
          return taskData;

  // 8. Handle errors appropriately
  //    - Wrap everything in a try-catch block
  //    - Throw meaningful error messages

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "user", content: fullUserPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    const responseContent = completion.choices[0]?.message?.content;
    if (!responseContent) {
      throw new Error("No response from AI");
    }

    const taskData = extractTaskFromAIResponse(responseContent);
    return taskData;

  } catch (error) {
    throw new Error(
      `Failed to generate task with AI: ${error.message}`
    );
  }

  throw new Error(
    "TODO: Complete the generateTaskWithAI function - see instructions above"
  );
}

//Add Password Reset Functionality

//**Objective:** Implement password reset with email verification.

//**Requirements:**

// 1. Create password reset endpoint that generates a reset token
   const passwordResetToken = crypto.randomBytes(32).toString("hex");
   await User.updateOne({ email }, { passwordResetToken });

   // 2. Send reset email with reset link (simulate with console.log)
   console.log(`Password reset link: https://yourapp.com/reset-password?token=${passwordResetToken}`);

   // 3. Create reset password endpoint that validates reset token
   app.post("/api/auth/reset-password", async (req, res) => {
     const { token, newPassword } = req.body;
     const user = await User.findOne({ passwordResetToken: token });
     if (!user) {
       return res.status(400).send("Invalid or expired reset token");
     }
     user.password = newPassword;
     user.passwordResetToken = undefined;
     await user.save();
     res.send("Password has been reset");
   });

   // 4. Update user password in database
    user.password = newPassword;
    user.passwordResetToken = undefined;
    await user.save();

// Add Email Verification

// **Objective:** Implement email verification for new registrations.

// **Requirements:**

// 1. Add email verification field to User model
    const verificationToken = crypto.randomBytes(32).toString("hex");
    await User.updateOne({ email }, { verificationToken });

   // 2. Generate verification token during registration
   await User.updateOne({ email }, { verificationToken });

   // 3. Send verification email (simulate with console.log)
   console.log(`Verification link: https://yourapp.com/verify-email?token=${verificationToken}`);

   // 4. Create verification endpoint to confirm email
   app.get("/api/auth/verify-email", async (req, res) => {
     const { token } = req.query;
     const user = await User.findOne({ verificationToken: token });
     if (!user) {
       return res.status(400).send("Invalid or expired verification token");
     }
     user.isVerified = true;
     user.verificationToken = undefined;
     await user.save();
     res.send("Email has been verified");
   });

   // 5. Update user verification status
    user.isVerified = true;
    await user.save();


