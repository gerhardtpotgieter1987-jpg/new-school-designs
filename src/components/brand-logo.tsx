import { useEffect, useState } from "react";

export function BrandLogo({ className = "" }: { className?: string }) {
  const [logoSource, setLogoSource] = useState("/new-school-designs-logo.png");

  useEffect(() => {
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
      const data = pixels.data;
      const background = [data[0], data[1], data[2]];
      const distance = (index: number) => Math.sqrt((data[index] - background[0]) ** 2 + (data[index + 1] - background[1]) ** 2 + (data[index + 2] - background[2]) ** 2);
      const threshold = 24;
      const visited = new Uint8Array(canvas.width * canvas.height);
      const queue = new Int32Array(canvas.width * canvas.height);
      let head = 0;
      let tail = 0;
      const add = (x: number, y: number) => {
        const point = y * canvas.width + x;
        if (visited[point]) return;
        visited[point] = 1;
        const index = point * 4;
        if (distance(index) <= threshold) queue[tail++] = point;
      };
      for (let x = 0; x < canvas.width; x++) { add(x, 0); add(x, canvas.height - 1); }
      for (let y = 1; y < canvas.height - 1; y++) { add(0, y); add(canvas.width - 1, y); }
      while (head < tail) {
        const point = queue[head++];
        const x = point % canvas.width;
        const y = Math.floor(point / canvas.width);
        data[point * 4 + 3] = 0;
        if (x > 0) add(x - 1, y);
        if (x + 1 < canvas.width) add(x + 1, y);
        if (y > 0) add(x, y - 1);
        if (y + 1 < canvas.height) add(x, y + 1);
      }
      context.putImageData(pixels, 0, 0);
      if (active) setLogoSource(canvas.toDataURL("image/png"));
    };
    image.src = "/new-school-designs-logo.png";
    return () => { active = false; };
  }, []);

  return <img className={className} src={logoSource} alt="New School Designs — Website and App Development" />;
}
