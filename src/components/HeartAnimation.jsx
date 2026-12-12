
import { useEffect, useRef, useState } from "react";
import "./HeartAnimation.css";

export default function HeartAnimation() {
    const canvasRef = useRef(null);
    const [isHeart, setIsHeart] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");

        let width, height;
        let particles = [];
        let animationId;
        let heartMode = false;
        let lastTime = 0;
        let pulse = 1;

        const COUNT = 1100;

        const random = (min, max) =>
            Math.random() * (max - min) + min;

        function getHeartPoint() {
            const t = Math.random() * Math.PI * 2;
            const r = Math.sqrt(Math.random());

            const hx = 16 * Math.pow(Math.sin(t), 3);
            const hy =
                13 * Math.cos(t) -
                5 * Math.cos(2 * t) -
                2 * Math.cos(3 * t) -
                Math.cos(4 * t);

            const scale = Math.min(width, height) * 0.019;

            return {
                x: width / 2 + hx * scale * r,
                y: height * 0.42 - hy * scale * r,
            };
        }

        function createParticles() {
            particles = Array.from({ length: COUNT }, () => {
                const x = random(0, width);
                const y = random(0, height);
                const target = getHeartPoint();

                return {
                    x,
                    y,
                    vx: random(-0.5, 0.5),
                    vy: random(-0.5, 0.5),
                    targetX: target.x,
                    targetY: target.y,
                    size: random(0.7, 2.2),
                    alpha: random(0.5, 1),
                    glow: random(5, 16),
                    phase: random(0, Math.PI * 2),
                    color: [
                        "#ff003c",
                        "#ff1744",
                        "#ff2855",
                        "#ff496c",
                        "#ff7890"
                    ][Math.floor(random(0, 5))]
                };
            });
        }

        function resize() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);

            width = window.innerWidth;
            height = window.innerHeight;

            canvas.width = width * dpr;
            canvas.height = height * dpr;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            createParticles();
        }

        function toggleMode(value) {
            heartMode = value;

            particles.forEach((p) => {
                if (heartMode) {
                    const target = getHeartPoint();
                    p.targetX = target.x;
                    p.targetY = target.y;
                }
            });
        }

        function animate(time) {
            const delta = Math.min((time - (lastTime || time)) / 16.67, 2);
            lastTime = time;

            ctx.clearRect(0, 0, width, height);

            // Yurakning tabiiy pulsatsiyasi
            const targetPulse = heartMode
                ? 1 + Math.sin(time * 0.003) * 0.035
                : 1;

            pulse += (targetPulse - pulse) * 0.08;

            particles.forEach((p) => {
                const wave = time * 0.0015 + p.phase;

                if (heartMode) {
                    // Yurak shakliga tortilish
                    const centerX = width / 2;
                    const centerY = height * 0.42;

                    const targetX =
                        centerX + (p.targetX - centerX) * pulse;

                    const targetY =
                        centerY + (p.targetY - centerY) * pulse;

                    const dx = targetX - p.x;
                    const dy = targetY - p.y;

                    p.vx += dx * 0.012 * delta;
                    p.vy += dy * 0.012 * delta;

                    // Yurak ichidagi jonli harakat
                    p.vx += Math.sin(wave) * 0.018 * delta;
                    p.vy += Math.cos(wave * 1.2) * 0.018 * delta;

                    p.vx *= Math.pow(0.91, delta);
                    p.vy *= Math.pow(0.91, delta);
                } else {
                    // Butun ekranda erkin suzish
                    p.vx += Math.sin(wave) * 0.025 * delta;
                    p.vy += Math.cos(wave * 0.8) * 0.025 * delta;

                    p.vx += random(-0.018, 0.018) * delta;
                    p.vy += random(-0.018, 0.018) * delta;

                    p.vx *= Math.pow(0.985, delta);
                    p.vy *= Math.pow(0.985, delta);

                    const speed = Math.hypot(p.vx, p.vy);

                    if (speed > 1.2) {
                        p.vx *= 1.2 / speed;
                        p.vy *= 1.2 / speed;
                    }
                }

                p.x += p.vx * delta;
                p.y += p.vy * delta;

                // Ekran chegarasidan chiqsa qarama-qarshi tomondan qaytadi
                if (p.x < -5) p.x = width + 5;
                if (p.x > width + 5) p.x = -5;
                if (p.y < -5) p.y = height + 5;
                if (p.y > height + 5) p.y = -5;

                // Yaltirash
                const twinkle =
                    0.65 + Math.sin(time * 0.003 + p.phase) * 0.35;

                const size =
                    p.size * (1 + Math.sin(time * 0.002 + p.phase) * 0.15);

                ctx.beginPath();
                ctx.arc(p.x, p.y, size, 0, Math.PI * 2);

                ctx.globalAlpha = p.alpha * twinkle;
                ctx.fillStyle = p.color;
                ctx.shadowBlur = p.glow;
                ctx.shadowColor = p.color;
                ctx.fill();
            });

            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;

            animationId = requestAnimationFrame(animate);
        }

        function handleToggle(event) {
            toggleMode(event.detail);
        }

        resize();

        window.addEventListener("resize", resize);
        window.addEventListener("heart-toggle", handleToggle);

        animationId = requestAnimationFrame(animate);

        return () => {
            cancelAnimationFrame(animationId);
            window.removeEventListener("resize", resize);
            window.removeEventListener("heart-toggle", handleToggle);
        };
    }, []);

    function handleClick() {
        const next = !isHeart;
        setIsHeart(next);

        window.dispatchEvent(
            new CustomEvent("heart-toggle", {
                detail: next
            })
        );
    }

    return (
        <main className="heart-animation">
            <canvas ref={canvasRef} />

            <div className="heart-content">
                <p className="heart-subtitle">
                    {isHeart ? "MADE WITH LOVE" : "A LITTLE MAGIC"}
                </p>

                <button
                    className={`heart-button ${isHeart ? "active" : ""}`}
                    onClick={handleClick}
                    aria-label="Create or release heart"
                >
                    <span>♥</span>
                </button>

                <p className="heart-hint">
                    {isHeart ? "CLICK TO RELEASE" : "CLICK TO CREATE LOVE"}
                </p>
            </div>
        </main>
    );
}
