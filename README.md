# ECHO-BIRD
AI-powered Organizational Memory System that connects organizational knowledge, retrieves historical context and proactively discovers forgotten information.

## Repository Structure

- `backend/` — FastAPI backend service
- `Eco Bird/` — Frontend application

## Backend Setup & Run (`backend/`)

For full details and environment variable documentation, see [backend/README.md](backend/README.md).

### Prerequisites

- Python 3.10+
- `pip`

### 1. Create and Activate a Virtual Environment

From the `backend/` directory:

```bash
cd backend
```

**Windows (PowerShell):**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure Environment Variables

Copy `backend/.env.example` to `backend/.env` and update values as needed:

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

> Never commit `.env` or real secrets into version control.

### 4. Run the Development Server

```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Available endpoints:

- Health check: `GET http://127.0.0.1:8000/health`
- Versioned health check: `GET http://127.0.0.1:8000/api/v1/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

### 5. Run Tests

```bash
pytest
```

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
