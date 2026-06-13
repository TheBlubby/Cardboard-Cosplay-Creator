import { GoogleGenAI } from "@google/genai";
import { fileToBase64, getSafeEnvApiKey } from "../utils";
import { ReferenceImage } from "../types";

const IMAGE_MODEL_NAME = 'gemini-3-pro-image-preview';
const TEXT_MODEL_NAME = 'gemini-3-flash-preview';

const getClient = () => {
  // Allow picking up key from LocalStorage for local dev, or standard env var
  const envKey = getSafeEnvApiKey();
  const apiKey = localStorage.getItem('gemini_api_key') || envKey;
  
  if (!apiKey) throw new Error("API Key not selected");
  return new GoogleGenAI({ apiKey });
};

const PROMPT_TEMPLATES = {
  prep: (char: string, source: string) => `
    A young woman standing in her room holding plain cardboard sheets, scissors, tape, glue and markers scattered around, clear DIY workspace, no costume yet, simple casual home clothes, relaxed neutral pose, natural window daylight, unstyled hair, no makeup, realistic photo style, early preparation stage, in the background a small rough hand-drawn sketch or blueprint on cardboard inspired by ${char} from ${source}, barely visible and out of focus, subtle bait detail, slightly imperfect framing, casual handheld phone camera look, minor blur or noise, vertical portrait, high realism
  `,
  prepWithClothing: (char: string, source: string) => `
    A young woman standing in her room holding plain cardboard sheets, scissors, tape, glue and markers scattered around, clear DIY workspace.

    She is wearing the EXACT same clothing outfit as shown in the provided clothing reference image.
    The clothing must match the reference in style, silhouette, colors and layers.
    This replaces any casual or home clothing.

    No makeup at all.
    Bare natural face, natural skin texture visible.
    No foundation, no lipstick, no eyeliner, no mascara, no blush.

    Early preparation stage, relaxed neutral pose.
    Natural window daylight, realistic photo style.

    In the background a small rough hand-drawn sketch or blueprint on cardboard inspired by ${char} from ${source}, barely visible and out of focus.

    Slightly imperfect framing, handheld smartphone photo, minor blur or noise.
    Vertical portrait, high realism.
  `,
  final: (char: string, source: string) => `
    The same woman fully transformed into a visually stunning costume inspired by ${char} from ${source}, an ultra-detailed costume made entirely from cardboard, visible cardboard texture under thin hand-painted layers, artistic hand-painted surface with brush strokes visible, layered cardboard geometry and clean cuts, premium handmade craftsmanship, strong character likeness through form and color accents, no tools or stationery visible in the scene, environment kept clean and minimal, ambient lighting and background matched to the character’s vibe, dramatic moody lighting, confident pose, mirror selfie taken with a handheld smartphone, phone visible in frame, natural phone camera quality, slightly imperfect framing, realistic reflections, ultra high detail, vertical portrait, looks like a viral mirror photo taken at home
  `,
  fail: (char: string, source: string) => `
    The same woman in an early mid-process stage of an unfinished cardboard costume inspired by ${char} from ${source}, loosely attached cardboard pieces, wrong proportions, asymmetrical shapes, missing parts, temporary taped elements, flat unpainted cardboard mixed with messy uneven paint tests, looks clearly incomplete and poorly assembled, no final form yet, visibly experimental and rough, in the background an evolving DIY workspace with cut cardboard scraps, discarded failed pieces, paper templates, spilled paint, open glue, scattered tools, clear signs of trial and error, same room and similar camera angle, awkward uncertain pose, handheld smartphone photo, imperfect framing, slight blur or noise, visible cardboard texture, vertical portrait, high realism
  `
};

export const generateImageStep = async (
  stepType: 'prep' | 'final' | 'fail',
  characterName: string,
  sourceName: string,
  userRefs: ReferenceImage[],
  contextImages: string[] = [], // Previous generated images
  costumeRef: ReferenceImage | null = null,
  prepClothingRef: ReferenceImage | null = null
): Promise<string> => {
  try {
    const ai = getClient();
    
    let prompt;
    if (stepType === 'prep' && prepClothingRef) {
      prompt = PROMPT_TEMPLATES.prepWithClothing(characterName, sourceName);
    } else {
      prompt = PROMPT_TEMPLATES[stepType](characterName, sourceName);
    }
    
    const parts: any[] = [{ text: prompt }];

    // 1. Add Context Images (previous steps)
    if (contextImages.length > 0) {
      parts.push({ text: "Context images (previous steps of this transformation):" });
      for (const dataUrl of contextImages) {
        if (typeof dataUrl === 'string') {
          const matches = dataUrl.match(/^data:(.+);base64,(.+)$/);
          if (matches) {
            parts.push({
              inlineData: {
                mimeType: matches[1],
                data: matches[2],
              },
            });
          }
        }
      }
    }

    // 2. Add Costume Reference (Optional) - Applies to all steps for visual guidance
    if (costumeRef) {
      const base64 = await fileToBase64(costumeRef.file);
      parts.push({ text: "Target costume reference (style guide):" });
      parts.push({
        inlineData: {
          mimeType: costumeRef.file.type,
          data: base64,
        },
      });
    }

    // 3. Add Prep Clothing Reference (Optional) - Only for Step 1
    if (stepType === 'prep' && prepClothingRef) {
       const base64 = await fileToBase64(prepClothingRef.file);
       parts.push({ text: "Clothing reference image (outfit she must wear):" });
       parts.push({
         inlineData: {
           mimeType: prepClothingRef.file.type,
           data: base64,
         },
       });
    }

    // 4. Add User Reference (Model)
    if (userRefs.length > 0 && stepType !== 'fail') {
       parts.push({ text: "Model reference (keep this person's identity):" });
       for (const ref of userRefs) {
        const base64 = await fileToBase64(ref.file);
        parts.push({
          inlineData: {
            mimeType: ref.file.type,
            data: base64,
          },
        });
      }
    }

    const response = await ai.models.generateContent({
      model: IMAGE_MODEL_NAME,
      contents: { parts },
      config: {
        imageConfig: {
          aspectRatio: "9:16",
          imageSize: "2K", 
        }
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("No image data found in response");

  } catch (error: any) {
    console.error(`Gemini Generation Error (${stepType}):`, error);
    throw new Error(error.message || "Failed to generate image.");
  }
};

export const generateSocialCaptions = async (
  characterName: string,
  sourceName: string
): Promise<string> => {
  try {
    const ai = getClient();
    const prompt = `
      Create social media captions for a DIY cosplay of ${characterName} from ${sourceName}.
      
      You must strictly follow this format exactly (include the specific red circle emoji and use English):
      
      🔴 TikTok — BIO / CHARACTER LORE (LONG)
      [Write a deep, lore-heavy text about the character's struggle, origin, or nature. Break it into short lines for readability. English language.]
      [Add relevant hashtags]

      📸 Instagram — SHORT + EMOJI
      [Short, aesthetic, punchy caption. 2-5 words + emojis. English language.]
      [Add relevant aesthetic hashtags]

      🧵 Threads — BAIT + QUESTION (to provoke engagement)
      [A philosophical or engaging question related to the character's lore to provoke comments. English language.]
      [Add relevant discussion hashtags]
    `;

    const response = await ai.models.generateContent({
      model: TEXT_MODEL_NAME,
      contents: prompt,
    });

    return response.text || "Failed to generate captions.";
  } catch (error) {
    console.error("Caption Generation Error", error);
    return "Could not generate captions at this time.";
  }
};