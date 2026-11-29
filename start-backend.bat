@echo off
echo Starting UrbanCityHub-AI Backend...
cd /d %~dp0backend
if not exist .env (
    copy .env.example .env
    echo Created .env from template. Please add your GEMINI_API_KEY.
)
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
pause
