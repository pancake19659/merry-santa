FROM python:3.12-slim

WORKDIR /app
COPY . .

RUN mkdir -p data/rooms data/gifts

ENV PORT=3000
EXPOSE 3000

CMD ["python", "server.py"]
