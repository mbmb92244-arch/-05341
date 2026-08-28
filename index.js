const express = require('express');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');

const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
    res.send('Server is running and ready for Audio & TV Live Streams!');
});

// נתיב הזרמת שמע מכל מקור (כולל שידורי טלוויזיה / וידאו HLS)
app.get('/stream', (req, res) => {
    const streamUrl = req.query.url;

    if (!streamUrl) {
        return res.status(400).send('Missing stream URL parameter (?url=...)');
    }

    // הגדרת כותרות להזרמת שמע בפורמט MP3
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Transfer-Encoding', 'chunked');

    // הרצת FFmpeg לחילוץ השמע מהשידור והמרתו ל-MP3 בזמן אמת
    const ffmpeg = spawn(ffmpegPath, [
        '-re',
        '-i', streamUrl,
        '-vn',                    // התעלם מוידאו (חלץ שמע בלבד)
        '-acodec', 'libmp3lame',  // המר ל-MP3
        '-ar', '44100',           // קצב דגימה standard
        '-ac', '2',               // סטריאו
        '-b:a', '128k',           // איכות שמע
        '-f', 'mp3',              // פורמט פלט
        'pipe:1'                  // העבר לפלט השרת
    ]);

    // העברת השמע למאזין
    ffmpeg.stdout.pipe(res);

    // טיפול בשגיאות ותסריט ניתוק
    ffmpeg.stderr.on('data', (data) => {
        // לוגים לצורך דיבאג במידת הצורך
    });

    req.on('close', () => {
        ffmpeg.kill('SIGKILL');
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
