FROM python:3.12-slim
WORKDIR /uygulama
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN useradd --create-home kutuphane && mkdir veri && chown kutuphane:kutuphane veri
COPY app/ app/
USER kutuphane
EXPOSE 8000
CMD ["sh", "-c", "python -m app.tohum && exec uvicorn app.main:app --host 0.0.0.0 --port 8000"]
