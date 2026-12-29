FROM python:3.12-slim
WORKDIR /app
COPY docker/catalog-publisher/publish.py /app/publish.py
RUN chmod 0555 /app/publish.py && mkdir -p /catalog-output && chmod 0775 /catalog-output
ENTRYPOINT ["python", "/app/publish.py"]
CMD ["build"]
