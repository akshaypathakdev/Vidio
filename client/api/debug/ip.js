export default function handler(req, res) {
    const clientIP = req.headers["x-forwarded-for"]
        ?.split(",")[0]
        ?.trim();

    res.status(200).json({
        message: "Vercel Function is working",
        clientIP,
        forwardedFor: req.headers["x-forwarded-for"],
        method: req.method,
    });
}
