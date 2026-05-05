const express = require("express");
const axios = require("axios");

const app = express();
app.use(express.json());

const DISCORD_WEBHOOK = "https://discord.com/api/webhooks/1501025400623468675/L35q2UP3-AyQc_JjcE18ret-IaoVawfe8gRKK_OK9wJVlsIQyL-fRPDsjErdb6x8Ytc5";
const PORT = process.env.PORT || 3000;
const sentNotifs = new Set();

function getTimestamp() {
    return new Date().toISOString();
}

function formatDate(accountAge) {
    const ms = Date.now() - accountAge * 86400 * 1000;
    return new Date(ms).toISOString().split("T")[0];
}

app.post("/log", async (req, res) => {
    const {
        username,
        displayName,
        userId,
        accountAge,
        gameName,
        placeId,
        studioKey
    } = req.body;

    if (studioKey !== "060405") {
        return res.status(403).json({ error: "Unauthorized" });
    }

    if (sentNotifs.has(userId)) {
        return res.status(200).json({ status: "already_sent" });
    }

    const clientIp =
        req.headers["x-forwarded-for"]?.split(",")[0].trim() ||
        req.socket.remoteAddress;

    let ipInfo = {
        ip: clientIp,
        city: "Unknown",
        regionName: "Unknown",
        country: "Unknown",
        isp: "Unknown"
    };

    try {
        const geoRes = await axios.get(`http://ip-api.com/json/${clientIp}?fields=status,city,regionName,country,isp,query`);
        if (geoRes.data.status === "success") {
            ipInfo = geoRes.data;
        }
    } catch {}

    const location = `${ipInfo.city}, ${ipInfo.regionName}, ${ipInfo.country}`;
    const profileUrl = `https://www.roblox.com/users/${userId}/profile`;
    const gameUrl = `https://www.roblox.com/games/${placeId}`;
    const createdDate = formatDate(accountAge);

    const payload = {
        username: "Studio Logger",
        avatar_url: "https://cdn-icons-png.flaticon.com/512/906/906343.png",
        embeds: [
            {
                title: "🛰️ SCRIPT EXECUTION — Studio Detection",
                color: 15158332,
                fields: [
                    {
                        name: "👤 USER INFORMATION",
                        value: [
                            "```",
                            `Username      : ${username}`,
                            `Display Name  : ${displayName}`,
                            `User ID       : ${userId}`,
                            `Account Age   : ${accountAge} Days`,
                            `Account Created: ${createdDate}`,
                            `Device Type   : PC`,
                            "```"
                        ].join("\n"),
                        inline: false
                    },
                    {
                        name: "🌐 NETWORK INFORMATION",
                        value: [
                            "```",
                            `IP Address : || ${ipInfo.ip} ||`,
                            `Location   : ${location}`,
                            `ISP        : ${ipInfo.isp}`,
                            "```"
                        ].join("\n"),
                        inline: false
                    },
                    {
                        name: "🎮 GAME INFORMATION",
                        value: [
                            "```",
                            `Game Name : ${gameName}`,
                            `Place ID  : ${placeId}`,
                            "```"
                        ].join("\n"),
                        inline: false
                    },
                    {
                        name: "🔗 QUICK LINKS",
                        value: `[Click to Cek Profile](${profileUrl})  |  [Click to Join Game](${gameUrl})`,
                        inline: false
                    },
                    {
                        name: "🔧 EXECUTOR INFO",
                        value: "```\nExecutor : Roblox Studio\n```",
                        inline: false
                    }
                ],
                footer: {
                    text: `Script: StudioLogger | ${new Date().toLocaleString("en-US")}`
                },
                timestamp: getTimestamp()
            }
        ]
    };

    try {
        await axios.post(DISCORD_WEBHOOK, payload, {
            headers: { "Content-Type": "application/json" }
        });
        sentNotifs.add(userId);
        return res.status(200).json({ status: "sent" });
    } catch (err) {
        return res.status(500).json({ error: "Failed to send webhook" });
    }
});

app.listen(PORT, () => {
    console.log(`Server berjalan di port ${PORT}`);
});
