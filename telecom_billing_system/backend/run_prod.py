from waitress import serve
from app import app
import logging

if __name__ == '__main__':
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s: %(message)s')
    logging.info("Starting Waitress production server on http://0.0.0.0:5000...")
    serve(app, host='0.0.0.0', port=5000, threads=6)
