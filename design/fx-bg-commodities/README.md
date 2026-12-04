# FXLYF Commodities background

Extract the ZIP and open `preview.html` in your browser. The folder includes the ready-to-use 7680 × 4320 PNG.

## Regenerate on Windows

Open PowerShell in the extracted folder with Python 3 installed, then run:

```powershell
py -m pip install Pillow
py .\generate-8k.py
```

The script reads the included `source.png` and writes `fxlyf-commodities-8k.png` next to it. The 8K file is a Lanczos upscale of the supplied 1672 × 941 image, so its detail comes from the original.

## Use on your Commodities page

Copy `commodities-background.css` and `fxlyf-commodities-8k.png` into the same directory. Load the stylesheet and add the class to your existing hero container.

```html
<section class="commodities-background">
  <!-- Your existing hero content -->
</section>
```

The preview uses a 16:9 container to show the full image. If your page sets a different hero aspect ratio, `background-size: cover` fills the hero and crops the excess around the edges.
