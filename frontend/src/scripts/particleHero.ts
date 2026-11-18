export function initParticleHero(): void {
  const particleCanvas = document.getElementById("particleCanvas") as HTMLCanvasElement | null;
  const particleHero = particleCanvas?.closest<HTMLElement>(".premium-hero");

  if (!particleCanvas || !particleHero) return;

  import("three")
    .then((THREE) => {
      const {
        Scene,
        OrthographicCamera,
        WebGLRenderer,
        BufferGeometry,
        BufferAttribute,
        PointsMaterial,
        Points,
        Color,
        AdditiveBlending,
      } = THREE;

      const scene = new Scene();
      const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
      camera.position.z = 2;

      const renderer = new WebGLRenderer({
        canvas: particleCanvas,
        alpha: true,
        antialias: true,
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);

      const particleCount = 6500;
      const positions = new Float32Array(particleCount * 3);
      const targets = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const color = new Color();
      const random = (min: number, max: number) => min + Math.random() * (max - min);

      for (let i = 0; i < particleCount; i += 1) {
        const index = i * 3;
        positions[index] = random(-1.8, 1.8);
        positions[index + 1] = random(-1.05, 1.05);
        positions[index + 2] = random(-0.18, 0.18);
        targets[index] = positions[index];
        targets[index + 1] = positions[index + 1];
        targets[index + 2] = positions[index + 2];
        color.setHSL(random(0.56, 0.62), random(0.45, 0.85), random(0.45, 0.8));
        colors[index] = color.r;
        colors[index + 1] = color.g;
        colors[index + 2] = color.b;
      }

      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new BufferAttribute(positions, 3));
      geometry.setAttribute("color", new BufferAttribute(colors, 3));

      const material = new PointsMaterial({
        size: 0.009,
        vertexColors: true,
        transparent: true,
        opacity: 0.95,
        blending: AdditiveBlending,
        depthWrite: false,
      });

      const particles = new Points(geometry, material);
      scene.add(particles);

      const sourceImage = new Image();
      sourceImage.src = "/assets/particle-trading.svg";
      sourceImage.onload = () => {
        const sampleCanvas = document.createElement("canvas");
        const sampleSize = 150;
        sampleCanvas.width = sampleSize;
        sampleCanvas.height = sampleSize;
        const context = sampleCanvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;

        context.drawImage(sourceImage, 0, 0, sampleSize, sampleSize);
        const pixels = context.getImageData(0, 0, sampleSize, sampleSize).data;
        const imageTargets: Array<{ x: number; y: number }> = [];

        for (let y = 0; y < sampleSize; y += 1) {
          for (let x = 0; x < sampleSize; x += 1) {
            const pixel = (y * sampleSize + x) * 4;
            if (
              pixels[pixel + 3] > 40 &&
              pixels[pixel] + pixels[pixel + 1] + pixels[pixel + 2] > 80
            ) {
              imageTargets.push({ x, y });
            }
          }
        }

        if (!imageTargets.length) return;

        for (let i = 0; i < particleCount; i += 1) {
          const point = imageTargets[i % imageTargets.length];
          const index = i * 3;
          targets[index] = (point.x / sampleSize - 0.5) * 2.65;
          targets[index + 1] = -((point.y / sampleSize - 0.5) * 1.7);
          targets[index + 2] = random(-0.06, 0.06);
          const pIdx = (point.y * sampleSize + point.x) * 4;
          color.setRGB(pixels[pIdx] / 255, pixels[pIdx + 1] / 255, pixels[pIdx + 2] / 255);
          colors[index] = Math.max(color.r, 0.18);
          colors[index + 1] = Math.max(color.g, 0.35);
          colors[index + 2] = Math.max(color.b, 0.65);
        }
        geometry.attributes.color.needsUpdate = true;
      };

      const resize = () => {
        const width = particleCanvas.clientWidth || window.innerWidth;
        const height = particleCanvas.clientHeight || window.innerHeight;
        renderer.setSize(width, height, false);
        const responsiveScale = Math.max(0.85, Math.min(1.2, width / 1200));
        const targetPixelSize = 4.6 * responsiveScale;
        material.size = (targetPixelSize * 2) / height;
        camera.left = -width / height;
        camera.right = width / height;
        camera.top = 1;
        camera.bottom = -1;
        camera.updateProjectionMatrix();
      };

      let progress = 0;
      const updateProgress = () => {
        const rect = particleHero.getBoundingClientRect();
        const travel = Math.max(particleHero.offsetHeight - window.innerHeight, 1);
        const nextProgress = Math.max(0, Math.min(1, -rect.top / travel));
        progress += (nextProgress - progress) * 0.08;
      };

      const animate = () => {
        requestAnimationFrame(animate);
        updateProgress();
        const eased = progress * progress * (3 - 2 * progress);
        const positionAttr = geometry.attributes.position as InstanceType<typeof BufferAttribute>;
        const arr = positionAttr.array as Float32Array;

        for (let i = 0; i < particleCount; i += 1) {
          const index = i * 3;
          const scatterX = Math.sin(i * 12.9898) * 0.05;
          const scatterY = Math.cos(i * 78.233) * 0.05;
          arr[index] += (targets[index] + scatterX * (1 - eased) - arr[index]) * 0.075;
          arr[index + 1] += (targets[index + 1] + scatterY * (1 - eased) - arr[index + 1]) * 0.075;
          arr[index + 2] += (targets[index + 2] - arr[index + 2]) * 0.075;
        }
        positionAttr.needsUpdate = true;
        particles.rotation.y = (1 - eased) * 0.05;
        renderer.render(scene, camera);
      };

      resize();
      window.addEventListener("resize", resize, { passive: true });
      animate();
    })
    .catch(() => {
      particleCanvas.classList.add("particle-fallback");
    });
}

