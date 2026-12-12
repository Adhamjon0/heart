
import { useEffect, useRef, useState } from "react";
import "./HeartAnimation.css";

const PARTICLE_COUNT = 1600;

const shuffle = (array) => {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
};

function createShape(stage) {
    const canvas = document.createElement("canvas");
    canvas.width = 1000;
    canvas.height = 650;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.strokeStyle = "white";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (stage === 0) {
        // Konvert
        ctx.beginPath();
        ctx.moveTo(250, 190);
        ctx.lineTo(750, 190);
        ctx.lineTo(750, 480);
        ctx.lineTo(250, 480);
        ctx.closePath();
        ctx.stroke();

        // Konvert qopqog'i
        ctx.beginPath();
        ctx.moveTo(250, 190);
        ctx.lineTo(500, 365);
        ctx.lineTo(750, 190);
        ctx.stroke();

        // Pastki buklamalar
        ctx.beginPath();
        ctx.moveTo(250, 480);
        ctx.lineTo(430, 335);
        ctx.moveTo(750, 480);
        ctx.lineTo(570, 335);
        ctx.stroke();

        // For You
        ctx.font = "bold 76px Georgia";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("For You", 500, 420);
    }

    if (stage === 1) {
        ctx.font = "bold 112px Georgia";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Mittivoy", 500, 325);
    }

    if (stage === 2) {
        // Mittivoy yozuvi
        ctx.font = "bold 100px Georgia";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("Mittivoy", 500, 485);
    }

    const pixels = ctx.getImageData(0, 0, 1000, 650).data;
    const candidates = [];

    for (let y = 2; y < 650; y += 2) {
        for (let x = 2; x < 1000; x += 2) {
            const index = (y * 1000 + x) * 4;

            if (pixels[index + 3] > 100) {
                candidates.push({
                    x: x + (Math.random() - 0.5) * 1.2,
                    y: y + (Math.random() - 0.5) * 1.2,
                });
            }
        }
    }

    shuffle(candidates);

    return Array.from({ length: PARTICLE_COUNT }, (_, i) => {
        return candidates[i % candidates.length];
    });
}

// 3D yurak zarrachalarini yaratish
function create3DHeartPoints() {
    const points = [];
    const angleSteps = 52;
    const radialSteps = 7;
    const depthSteps = 5;

    for (let d = 0; d < depthSteps; d++) {
        const depth = (d / (depthSteps - 1)) * 2 - 1;

        for (let rIndex = 2; rIndex <= radialSteps; rIndex++) {
            const r = rIndex / radialSteps;

            for (let i = 0; i < angleSteps; i++) {
                const t = (i / angleSteps) * Math.PI * 2;

                const heartX = 16 * Math.pow(Math.sin(t), 3);

                const heartY =
                    13 * Math.cos(t) -
                    5 * Math.cos(2 * t) -
                    2 * Math.cos(3 * t) -
                    Math.cos(4 * t);

                points.push({
                    x: heartX * r * 5.2,
                    y: -heartY * r * 5.2,
                    z: depth * Math.sqrt(1 - r * r) * 34,
                    size: 1.05 + Math.random() * 0.8,
                    phase: Math.random() * Math.PI * 2,
                });
            }
        }
    }

    return points;
}

export default function HeartAnimation() {
    const canvasRef = useRef(null);
    const [stage, setStage] = useState(0);
    const stageRef = useRef(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");

        let width = 0;
        let height = 0;
        let scale = 1;
        let offsetX = 0;
        let offsetY = 0;

        let particles = [];
        let stars = [];
        let petals = [];

        let frame;
        let flash = 0;
        let pulse = 0;
        let messageTimer;

        // Yurakning aylanish burchaklari
        let heartRotationY = -0.25;
        let heartRotationX = 0.12;

        let isDraggingHeart = false;
        let lastPointerX = 0;
        let lastPointerY = 0;

        let heartPoints = create3DHeartPoints();

        const shapes = [
            createShape(0),
            createShape(1),
            createShape(2),
        ];

        function resize() {
            const dpr = window.devicePixelRatio || 1;

            width = window.innerWidth;
            height = window.innerHeight;

            canvas.width = width * dpr;
            canvas.height = height * dpr;

            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            scale = Math.min(width / 1000, height / 650) * 0.9;

            offsetX = width / 2;
            offsetY = height / 2;

            if (particles.length) {
                setTargets(stageRef.current);
            }
        }

        // Yulduzlar
        function createStars() {
            stars = Array.from({ length: 150 }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                size: 0.4 + Math.random() * 1.5,
                speed: 0.12 + Math.random() * 0.42,
                alpha: 0.2 + Math.random() * 0.7,
                phase: Math.random() * Math.PI * 2,
                drift: (Math.random() - 0.5) * 0.3,
            }));
        }

        function drawStars() {
            stars.forEach((star) => {
                star.phase += 0.025;
                star.y -= star.speed;
                star.x += star.drift;

                if (star.y < -5) {
                    star.y = height + 5;
                    star.x = Math.random() * width;
                }

                if (star.x < 0) star.x = width;
                if (star.x > width) star.x = 0;

                const alpha =
                    star.alpha * (0.55 + Math.sin(star.phase) * 0.4);

                ctx.beginPath();
                ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);

                ctx.fillStyle = `rgba(255,255,255,${alpha})`;
                ctx.shadowBlur = 9;
                ctx.shadowColor = "rgba(190,210,255,0.9)";
                ctx.fill();
            });

            ctx.shadowBlur = 0;
        }

        // Atirgul yaproqlari
        function createPetals() {
            petals = Array.from({ length: 30 }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                size: 5 + Math.random() * 9,
                speed: 0.45 + Math.random() * 1.15,
                drift: (Math.random() - 0.5) * 1.1,
                rotation: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 0.035,
                sway: Math.random() * Math.PI * 2,
                opacity: 0.35 + Math.random() * 0.5,
            }));
        }

        function drawPetals() {
            if (stageRef.current < 2) return;

            petals.forEach((petal) => {
                petal.sway += 0.018;

                petal.x +=
                    petal.drift + Math.sin(petal.sway) * 0.45;

                petal.y += petal.speed;
                petal.rotation += petal.spin;

                if (petal.y > height + 25) {
                    petal.y = -25;
                    petal.x = Math.random() * width;
                }

                if (petal.x < -30) petal.x = width + 20;
                if (petal.x > width + 30) petal.x = -20;

                ctx.save();

                ctx.translate(petal.x, petal.y);
                ctx.rotate(petal.rotation);
                ctx.globalAlpha = petal.opacity;

                const gradient = ctx.createLinearGradient(
                    -petal.size,
                    -petal.size,
                    petal.size,
                    petal.size
                );

                gradient.addColorStop(0, "#ffb0c0");
                gradient.addColorStop(0.45, "#e83d62");
                gradient.addColorStop(1, "#8d102e");

                ctx.fillStyle = gradient;
                ctx.shadowColor = "rgba(255,45,90,0.65)";
                ctx.shadowBlur = 12;

                ctx.beginPath();

                ctx.moveTo(0, petal.size);

                ctx.bezierCurveTo(
                    -petal.size * 1.25,
                    petal.size * 0.2,
                    -petal.size * 0.8,
                    -petal.size * 1.2,
                    0,
                    -petal.size
                );

                ctx.bezierCurveTo(
                    petal.size * 0.8,
                    -petal.size * 1.2,
                    petal.size * 1.25,
                    petal.size * 0.2,
                    0,
                    petal.size
                );

                ctx.fill();
                ctx.restore();
            });

            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
        }

        // 3D zarrachali yurak
        function draw3DHeart() {
            if (stageRef.current < 2) return;

            const beat =
                1 + Math.pow(Math.max(0, Math.sin(pulse)), 12) * 0.075;

            const centerX = offsetX;
            const centerY = offsetY - 125 * scale;

            const baseScale = Math.min(scale * 2.4, 1.5) * beat;

            // Barmoq bilan ushlanmagan paytda avtomatik aylanish
            if (!isDraggingHeart) {
                heartRotationY += 0.0028;
            }

            heartPoints.forEach((point) => {
                point.phase += 0.025;

                // Y o'qi bo'yicha aylanish
                const x1 =
                    point.x * Math.cos(heartRotationY) -
                    point.z * Math.sin(heartRotationY);

                const z1 =
                    point.x * Math.sin(heartRotationY) +
                    point.z * Math.cos(heartRotationY);

                // X o'qi bo'yicha aylanish
                const y2 =
                    point.y * Math.cos(heartRotationX) -
                    z1 * Math.sin(heartRotationX);

                const z2 =
                    point.y * Math.sin(heartRotationX) +
                    z1 * Math.cos(heartRotationX);

                // Perspektiva
                const perspective = 430 / (430 + z2);

                const x = centerX + x1 * perspective * baseScale;
                const y = centerY + y2 * perspective * baseScale;

                const depthAlpha = Math.max(
                    0.28,
                    Math.min(1, (perspective - 0.65) * 1.7)
                );

                const shimmer =
                    0.72 + Math.sin(point.phase) * 0.25;

                const radius =
                    point.size * perspective * Math.min(scale, 1.1);

                ctx.beginPath();
                ctx.arc(
                    x,
                    y,
                    Math.max(0.65, radius),
                    0,
                    Math.PI * 2
                );

                ctx.globalAlpha = depthAlpha * shimmer;

                ctx.fillStyle =
                    z2 > 0 ? "#ff7895" : "#ff244f";

                ctx.shadowColor = "rgba(255,35,85,0.95)";
                ctx.shadowBlur = 9;
                ctx.fill();
            });

            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;
        }

        // Yurakni barmoq yoki sichqoncha bilan ushlash
        function handleHeartPointerDown(event) {
            if (stageRef.current < 2) return;

            isDraggingHeart = true;

            lastPointerX = event.clientX;
            lastPointerY = event.clientY;

            canvas.setPointerCapture?.(event.pointerId);
        }

        function handleHeartPointerMove(event) {
            if (!isDraggingHeart || stageRef.current < 2) return;

            const dx = event.clientX - lastPointerX;
            const dy = event.clientY - lastPointerY;

            heartRotationY += dx * 0.012;
            heartRotationX += dy * 0.009;

            heartRotationX = Math.max(
                -1.15,
                Math.min(1.15, heartRotationX)
            );

            lastPointerX = event.clientX;
            lastPointerY = event.clientY;
        }

        function handleHeartPointerUp() {
            isDraggingHeart = false;
        }

        // Konvert nuri
        function drawEnvelopeGlow() {
            if (stageRef.current !== 0) return;

            pulse += 0.025;

            const glow = 0.65 + Math.sin(pulse) * 0.12;
            const radius = 180 + Math.sin(pulse) * 15;

            const gradient = ctx.createRadialGradient(
                offsetX,
                offsetY,
                10,
                offsetX,
                offsetY,
                radius * scale
            );

            gradient.addColorStop(
                0,
                `rgba(255,255,255,${0.16 * glow})`
            );

            gradient.addColorStop(
                0.45,
                `rgba(180,205,255,${0.09 * glow})`
            );

            gradient.addColorStop(1, "rgba(255,255,255,0)");

            ctx.fillStyle = gradient;
            ctx.beginPath();

            ctx.arc(
                offsetX,
                offsetY,
                radius * scale,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }

        // O'tish paytidagi yorug'lik
        function drawFlash() {
            if (flash <= 0) return;

            const gradient = ctx.createRadialGradient(
                offsetX,
                offsetY,
                0,
                offsetX,
                offsetY,
                Math.max(width, height) * 0.65
            );

            gradient.addColorStop(
                0,
                `rgba(255,255,255,${flash * 0.35})`
            );

            gradient.addColorStop(
                1,
                "rgba(255,255,255,0)"
            );

            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);

            flash *= 0.91;

            if (flash < 0.01) flash = 0;
        }

        // Zarrachalar uchun yangi joylar
        function setTargets(nextStage) {
            const shape = shapes[nextStage];

            particles.forEach((p, i) => {
                const point = shape[i];

                p.targetX = offsetX + (point.x - 500) * scale;
                p.targetY = offsetY + (point.y - 325) * scale;
                p.isHeart = false;
            });
        }

        function initialize() {
            particles = Array.from(
                { length: PARTICLE_COUNT },
                () => ({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: 0,
                    vy: 0,
                    targetX: 0,
                    targetY: 0,
                    size: 0.8 + Math.random() * 1.1,
                    phase: Math.random() * Math.PI * 2,
                    isHeart: false,
                })
            );

            setTargets(0);
        }

        // Asosiy animatsiya
        function animate() {
            ctx.clearRect(0, 0, width, height);

            drawStars();
            drawEnvelopeGlow();
            drawPetals();

            pulse += 0.055;

            particles.forEach((p) => {
                p.phase += 0.025;

                const dx = p.targetX - p.x;
                const dy = p.targetY - p.y;

                p.vx += dx * 0.018;
                p.vy += dy * 0.018;

                p.vx *= 0.84;
                p.vy *= 0.84;

                p.x += p.vx;
                p.y += p.vy;

                const drawX = p.x;
                const drawY = p.y;

                const glow = 0.78 + Math.sin(p.phase) * 0.2;

                const isEnvelope = stageRef.current === 0;

                const color = isEnvelope
                    ? "255,255,255"
                    : "255,35,75";

                ctx.beginPath();
                ctx.arc(drawX, drawY, p.size, 0, Math.PI * 2);

                ctx.globalAlpha = glow;
                ctx.fillStyle = `rgb(${color})`;

                ctx.shadowBlur = isEnvelope ? 10 : 8;
                ctx.shadowColor = `rgba(${color},0.95)`;

                ctx.fill();
            });

            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;

            draw3DHeart();
            drawFlash();

            frame = requestAnimationFrame(animate);
        }

        // Bosish orqali bosqichni almashtirish
        function handleClick(event) {
            const x = event.clientX;
            const y = event.clientY;

            if (stageRef.current === 0) {
                const insideEnvelope =
                    x > offsetX - 270 * scale &&
                    x < offsetX + 270 * scale &&
                    y > offsetY - 155 * scale &&
                    y < offsetY + 165 * scale;

                if (insideEnvelope) {
                    flash = 1;

                    stageRef.current = 1;
                    setStage(1);

                    setTargets(1);
                }
            } else if (stageRef.current === 1) {
                const insideName =
                    x > offsetX - 240 * scale &&
                    x < offsetX + 240 * scale &&
                    y > offsetY - 100 * scale &&
                    y < offsetY + 100 * scale;

                if (insideName) {
                    flash = 0.75;

                    stageRef.current = 2;
                    setStage(2);

                    setTargets(2);
                    createPetals();

                    messageTimer = window.setTimeout(() => {
                        stageRef.current = 3;
                        setStage(3);
                    }, 2800);
                }
            }
        }

        function handleResize() {
            resize();
            createStars();

            if (stageRef.current >= 2) {
                createPetals();
            }
        }

        // Ishga tushirish
        resize();
        createStars();
        initialize();
        animate();

        canvas.addEventListener("click", handleClick);

        canvas.addEventListener(
            "pointerdown",
            handleHeartPointerDown
        );

        canvas.addEventListener(
            "pointermove",
            handleHeartPointerMove
        );

        canvas.addEventListener(
            "pointerup",
            handleHeartPointerUp
        );

        canvas.addEventListener(
            "pointercancel",
            handleHeartPointerUp
        );

        window.addEventListener("resize", handleResize);

        return () => {
            cancelAnimationFrame(frame);
            window.clearTimeout(messageTimer);

            canvas.removeEventListener("click", handleClick);

            canvas.removeEventListener(
                "pointerdown",
                handleHeartPointerDown
            );

            canvas.removeEventListener(
                "pointermove",
                handleHeartPointerMove
            );

            canvas.removeEventListener(
                "pointerup",
                handleHeartPointerUp
            );

            canvas.removeEventListener(
                "pointercancel",
                handleHeartPointerUp
            );

            window.removeEventListener("resize", handleResize);
        };
    }, []);

    return (
        <div className="heart-animation">
            <canvas
                ref={canvasRef}
                className="particle-canvas"
            />

            <div className="animation-caption">
                {stage === 0 && "A little surprise for you"}
                {stage === 1 && "For someone special"}
                {stage === 2 && "With all my heart"}
                {stage === 3 && "Forever and always"}
            </div>

            {stage === 3 && (
                <div className="love-message">
                    <span className="love-message-line">
                        You’re my
                    </span>

                    <span className="love-message-main">
                        beautiful <span>Mittivoy</span>
                    </span>

                    <span className="love-message-heart">
                        ♥
                    </span>
                </div>
            )}

            <div
                className={`animation-instruction ${stage === 3 ? "final-instruction" : ""
                    }`}
            >
                {stage === 0 && "Open your letter"}
                {stage === 1 && "Touch the name"}
                {stage === 2 && "A little love is in the air"}
                {stage === 3 && "Made just for you"}
            </div>

            <style>{`
                .love-message {
                    position: absolute;
                    z-index: 3;
                    top: 86%;
                    left: 50%;
                    width: min(92%, 680px);
                    transform: translate(-50%, -50%);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 7px;
                    text-align: center;
                    pointer-events: none;
                    animation: loveMessageReveal 2s
                        cubic-bezier(.2,.8,.2,1) both;
                }

                .love-message-line {
                    color: rgba(255, 224, 231, .88);
                    font-family: Georgia, serif;
                    font-size: clamp(17px, 2.6vw, 25px);
                    font-style: italic;
                    letter-spacing: 3px;
                    text-shadow: 0 0 18px
                        rgba(255, 92, 130, .45);
                }

                .love-message-main {
                    color: #fff0f3;
                    font-family: Georgia, serif;
                    font-size: clamp(25px, 4.5vw, 43px);
                    line-height: 1.2;
                    letter-spacing: 1px;
                    text-shadow:
                        0 0 8px rgba(255, 150, 175, .8),
                        0 0 25px rgba(255, 35, 85, .55);
                }

                .love-message-main span {
                    color: #ff6688;
                    font-style: italic;
                }

                .final-instruction {
                    bottom: 3% !important;
                }

                .love-message-heart {
                    margin-top: 2px;
                    color: #ff416c;
                    font-size: 23px;
                    text-shadow: 0 0 16px
                        rgba(255, 45, 95, .9);
                    animation: tinyHeartBeat 1.1s
                        ease-in-out infinite;
                }

                @keyframes loveMessageReveal {
                    from {
                        opacity: 0;
                        transform: translate(-50%, -35%);
                        filter: blur(9px);
                    }

                    to {
                        opacity: 1;
                        transform: translate(-50%, -50%);
                        filter: blur(0);
                    }
                }

                @keyframes tinyHeartBeat {
                    0%, 100% {
                        transform: scale(1);
                    }

                    14% {
                        transform: scale(1.25);
                    }

                    28% {
                        transform: scale(1);
                    }

                    42% {
                        transform: scale(1.18);
                    }

                    56% {
                        transform: scale(1);
                    }
                }

                @media (max-height: 600px) {
                    .love-message {
                        top: 84%;
                        gap: 2px;
                    }

                    .final-instruction {
                        bottom: 2% !important;
                    }

                    .love-message-main {
                        font-size: clamp(21px, 4vw, 32px);
                    }
                }
            `}</style>
        </div>
    );
}
