let running = false;
let savedIdeas = JSON.parse(localStorage.getItem("elite_saved_ideas")) || [];

window.onload = () => {
    updateSavedUI();
};

async function askGemini(apiKey, sysPrompt, userText, temp) {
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
    
    // এখানে [0] যুক্ত করে ঠিক করা হয়েছে
    return data.candidates[0].content.parts[0].text;
}

async function processLoop() {
    if (!running) return;

    const apiKey = document.getElementById("apiKey").value.trim();
    const status = document.getElementById("status");
    const box1 = document.getElementById("agent1Box");
    const box2 = document.getElementById("agent2Box");

    try {
        status.innerText = "🔍 নতুন সমস্যা খোঁজা হচ্ছে...";
        const topic = await askGemini(
            apiKey,
            "বিজ্ঞান, প্রযুক্তি বা ব্যবসার জন্য ১টি গভীর ও নতুন সমস্যার কথা বলো (সর্বোচ্চ ২ লাইনে)।",
            "নতুন একটি সমস্যা দাও।",
            0.9
        );

        status.innerText = "⚡ Agent 1 (টেসলা) আইডিয়া ভাবছে...";
        box1.innerText = "চিন্তা চলছে...";
        const idea = await askGemini(
            apiKey,
            "তুমি নিকোলা টেসলার মতো একজন উদ্ভাবক। প্রদত্ত সমস্যাটির একটি একদম নতুন ও বৈপ্লবিক সমাধান দাও।",
            `সমস্যা: ${topic}`,
            0.95
        );
        box1.innerText = `📌 বিষয়: ${topic}\n\n💡 আইডিয়া:\n${idea}`;

        status.innerText = "🔬 Agent 2 (আইনস্টাইন) লজিক দিয়ে যাচাই করছে...";
        box2.innerText = "বিশ্লেষণ চলছে...";
        const verified = await askGemini(
            apiKey,
            `তুমি আলবার্ট আইনস্টাইনের মতো তীক্ষ্ণ বিজ্ঞানী। আইডিয়াটি বাস্তবে কাজ করবে কি না তা কঠোর লজিক দিয়ে যাচাই করো।
            - অসম্ভব হলে উত্তরের শুরুতে লিখবে: [REJECTED]
            - যৌক্তিক ও বাস্তবায়নযোগ্য হলে শুরুতে লিখবে: [APPROVED] এবং এরপর চূড়ান্ত সমাধানটি লিখবে।`,
            `সমস্যা: ${topic}\n\nআইডিয়া: ${idea}`,
            0.2
        );
        box2.innerText = verified;

        if (verified.includes("[APPROVED]")) {
            status.innerText = "✅ আইডিয়া পাস করেছে! সেভ করা হলো।";
            const finalIdea = verified.replace("[APPROVED]", "").trim();
            const record = `🕒 ${new Date().toLocaleString()}\n📌 বিষয়: ${topic}\n\n🏆 চূড়ান্ত সমাধান:\n${finalIdea}`;
            
            savedIdeas.unshift(record);
            localStorage.setItem("elite_saved_ideas", JSON.stringify(savedIdeas));
            updateSavedUI();
        } else {
            status.innerText = "❌ আইডিয়াটি অবাস্তব হওয়ায় বাতিল হলো।";
        }
    } catch (err) {
        // এরর হলে যেন মেসেজটি মুছে না যায়
        running = false;
        document.getElementById("startBtn").disabled = false;
        document.getElementById("stopBtn").disabled = true;
        status.innerText = `⚠️ এরর: ${err.message}`;
        return;
    }

    if (running) {
        status.innerText += " (৩০ সেকেন্ড পর আবার চলবে...)";
        setTimeout(processLoop, 30000);
    }
}

function startThinking() {
    if (!document.getElementById("apiKey").value.trim()) {
        alert("আগে Gemini API Key দিন!");
        return;
    }
    running = true;
    document.getElementById("startBtn").disabled = true;
    document.getElementById("stopBtn").disabled = false;
    processLoop();
}

function stopThinking() {
    running = false;
    document.getElementById("startBtn").disabled = false;
    document.getElementById("stopBtn").disabled = true;
    document.getElementById("status").innerText = "🛑 বন্ধ করা হয়েছে।";
}

function updateSavedUI() {
    document.getElementById("count").innerText = savedIdeas.length;
    document.getElementById("savedContainer").innerHTML = savedIdeas
        .map(item => `<div class="saved-item">${item}</div>`)
        .join("");
}

function downloadFile() {
    if (savedIdeas.length === 0) return alert("কোনো সেভ করা আইডিয়া নেই!");
    const text = savedIdeas.join("\n\n" + "=".repeat(40) + "\n\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Elite_Ideas.txt";
    a.click();
}
