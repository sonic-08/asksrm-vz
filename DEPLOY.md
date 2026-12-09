# Deploying AskSRM for \$0 (Cloudflare Pages + Hugging Face Spaces)

## 1. Security First
Before pushing or deploying, **revoke the old Groq API key** that was previously in `.env.local.example` at [console.groq.com/keys](https://console.groq.com/keys) and generate a new one.

---

## 2. Backend on Hugging Face Spaces (Gradio + ZeroGPU Free)
Your Space: `https://huggingface.co/spaces/sonic-sivayya/asksrm-backend`

1. In your Space **Settings → Variables and secrets**, add:
   - **Secret:** `GROQ_API_KEY` = `<your-new-groq-api-key>`
   - **Variable:** `EMBEDDING_DEVICE` = `cpu`
   - **Variable (after Step 3):** `FRONTEND_URL` = `https://<your-project>.pages.dev`
2. Upload the backend files to the Space. Because `data/vector_data/chroma.sqlite3` is ~15.5 MB (over Hugging Face's 10 MB standard git limit), either:
   - **Option A (Recommended — `hf` CLI):**
     Install the HF CLI shown on your Space page and upload directly (excluding local caches, `.env`, and `README.md` so the Space's YAML header stays intact):
     ```powershell
     hf upload sonic-sivayya/asksrm-backend . --repo-type=space --exclude ".git/*" "node_modules/*" ".venv/*" ".next/*" "out/*" ".env" ".env.*" "README.md"
     ```
   - **Option B (Git LFS):**
     Clone the Space repo, run `git lfs track "*.sqlite3" "*.bin" "*.pdf"`, copy backend files (`app.py`, `main.py`, `requirements.txt`, `backend/`, `Agent/`, `RAG_pipeline/`, `guard_rails/`, `data/`), commit, and `git push`.
3. Once the Space status turns **Running**, verify:
   `https://sonic-sivayya-asksrm-backend.hf.space/health`
   → `{"status":"ok","service":"University Campus AI"}`

---

## 3. Frontend on Cloudflare Pages (Free Static Edge Hosting)
1. Push this repo to GitHub (`git push origin main`).
2. In [dash.cloudflare.com](https://dash.cloudflare.com), go to **Workers & Pages → Create → Pages → Connect to Git** and select your repository.
3. Configure build settings:
   - **Framework preset:** `Next.js (Static HTML Export)` (or `None`)
   - **Build command:** `npm run build`
   - **Build output directory:** `out`
4. Add **Environment variable** (Production & Preview):
   - `NEXT_PUBLIC_BACKEND_URL` = `https://sonic-sivayya-asksrm-backend.hf.space`
5. Deploy! Cloudflare Pages will publish your website at `https://<your-project>.pages.dev`.
6. Copy your `https://<your-project>.pages.dev` URL back to your Hugging Face Space as `FRONTEND_URL`.
