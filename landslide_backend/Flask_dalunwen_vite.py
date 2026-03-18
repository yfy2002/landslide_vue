import psycopg2
from psycopg2 import sql
from flask import Flask, request, jsonify
from flask_cors import CORS   # 可保留，但非必需
import riskcompute_dalunwen as risk_calculator

app = Flask(__name__)
CORS(app)  # 保留以便生产环境跨域

# 数据库配置（保持不变）
DB_HOST = 'localhost'
DB_PORT = 5433
DB_NAME = 'geodata'
DB_USER = 'postgres'
DB_PASSWORD = 'yz123456'
TABLE_NAME = '斜坡单元'
FIELD_ID = 'OBJECTID'
FIELD_RAINFALL_COEF = '降雨影响系数'
FIELD_SHAP_SUM = '条件因子SHAP之和'
LAYER_NAME_PREFIX = '斜坡单元.'

def get_db_connection():
    conn = psycopg2.connect(
        host=DB_HOST, port=DB_PORT, dbname=DB_NAME,
        user=DB_USER, password=DB_PASSWORD
    )
    return conn

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'}), 200

@app.route('/calculate', methods=['POST'])
def calculate():
    data = request.get_json()
    water_rate = data.get('water_rate', 0.0)
    rain_today = data.get('rain_today', 0.0)
    rain_prior = data.get('rain_prior', 0.0)

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        fields = sql.SQL(',').join([
            sql.Identifier(FIELD_ID),
            sql.Identifier(FIELD_RAINFALL_COEF),
            sql.Identifier(FIELD_SHAP_SUM)
        ])
        table = sql.Identifier(TABLE_NAME)
        query = sql.SQL("SELECT {} FROM {}").format(fields, table)
        cursor.execute(query)
        rows = cursor.fetchall()

        results = []
        for row in rows:
            feature_id = row[0]
            rainfall_coef = row[1]
            shap_sum = row[2]
            if rainfall_coef is None or shap_sum is None:
                risk_value = 0.0
                color_code = 1
            else:
                risk_value = risk_calculator.calculate_risk(
                    water_rate, rain_today, rain_prior,
                    rainfall_coef, shap_sum
                )
                if risk_value < 0.1:
                    color_code = 1
                elif risk_value < 0.25:
                    color_code = 2
                elif risk_value < 0.4:
                    color_code = 3
                elif risk_value < 0.55:
                    color_code = 4
                else:
                    color_code = 5
            fid = f"{LAYER_NAME_PREFIX}{feature_id}"
            results.append({'fid': fid, 'risk': round(risk_value, 4), 'colorCode': color_code})
        return jsonify(results), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        if cursor: cursor.close()
        if conn: conn.close()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)