const fs = require('fs');
const apiKey = process.env.GEMINI_API_KEY;

async function askGemini(sysPrompt, userText, temp) {
    const url = `https://googleapis.com{apiKey}`;
    const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ parts: [{ text: userText }] }],
            generationConfig: { temperature: temp }
        })
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message);
    return data.candidates.content.parts.text;
}

async function run247() {
    try {
        const topic = await askGemini(
            "বিজ্ঞান, প্রযুক্তি বা ব্যবসার জন্য ১টি গভীর ও নতুন সমস্যার কথা বলো (সর্বোচ্চ ২ লাইনে)।",
            "নতুন একটি সমস্যা দাও।",
            0.9
        );

        const idea = await askGemini(
            "তুমি নিকোলা টেসলার মতো একজন উদ্ভাবক। প্রদত্ত সমস্যাটির একটি একদম নতুন ও বৈপ্লবিক সমাধান দাও।",
            `সমস্যা: ${topic}`,
            0.95
        );

        const verified = await askGemini(
            `তুমি আলবার্ট আইনস্টাইনের মতো তীক্ষ্ণ বিজ্ঞানী। আইডিয়াটি বাস্তবে কাজ করবে কি না তা কঠোর লজিক দিয়ে যাচাই করো।
            - অসম্ভব হলে উত্তরের শুরুতে লিখবে: [REJECTED]
            - যৌক্তিক ও বাস্তবায়নযোগ্য হলে শুরুতে লিখবে: [APPROVED] এবং এরপর চূড়ান্ত সমাধানটি লিখবে।`,
            `সমস্যা: ${topic}\n\nআইডিয়া: ${idea}`,
            0.2
        );

        if (verified.includes("[APPROVED]")) {
            const clean = verified.replace("[APPROVED]", "").trim();
            const time = new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" });
            const log = `## 🌟 সময়: ${time}\n**বিষয়:** ${topic}\n\n**প্রাথমিক আইডিয়া:**\n${idea}\n\n**চূড়ান্ত সমাধান:**\n${clean}\n\n========================================\n\n`;
            fs.appendFileSync("approved_ideas.md", log, "utf8");
            console.log("Saved!");
        }
    } catch (e) {
        console.error(e.message);
    }
}

run247();
