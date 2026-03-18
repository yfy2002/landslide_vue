import psycopg2
import re
from psycopg2 import sql
from flask import Blueprint, request, jsonify
from flask_cors import cross_origin

# ================== 数据库配置 ==================
DB_HOST = 'localhost'
DB_PORT = 5433
DB_NAME = 'geodata'
DB_USER = 'postgres'
DB_PASSWORD = 'yz123456'
TABLE_NAME = '斜坡单元'           # 表名（中文）
GEOM_FIELD = 'geom'               # 几何字段名（未使用）

# 根据提供的字段列表，实际字段名如下
FIELD_ID = 'OBJECTID'                    # 主键字段（整型，若为OBJECTID请改为'OBJECTID'）
FIELD_SHAP_BASE = 'SHAP基准值'      # SHAP基准值
FIELD_RAINFALL_COEF = '降雨影响系数'  # 降雨影响系数
FIELD_SHAP_SUM = '条件因子SHAP之和'    # 条件因子SHAP之和

attribute_bp = Blueprint('attribute', __name__, url_prefix='/attribute')

def get_db_connection():
    """建立数据库连接"""
    conn = psycopg2.connect(
        host=DB_HOST,
        port=DB_PORT,
        dbname=DB_NAME,
        user=DB_USER,
        password=DB_PASSWORD
    )
    return conn

def extract_id_from_fid(fid):
    """
    从 WFS 的 fid 字符串中提取数字部分
    例如 "斜坡单元.1633" 返回 1633
    若无法提取则返回 None
    """
    match = re.search(r'\.(\d+)$', fid)
    if match:
        return int(match.group(1))
    else:
        return None

@attribute_bp.route('', methods=['GET'])
@cross_origin(origins='*')
def get_feature_attributes():
    fid_param = request.args.get('fid')
    if not fid_param:
        return jsonify({'error': '缺少参数 fid'}), 400

    # 从 fid 中提取数字 ID
    feature_id = extract_id_from_fid(fid_param)
    if feature_id is None:
        return jsonify({'error': f'无法从 fid 中提取数字ID: {fid_param}'}), 400

    conn = None
    cursor = None
    try:
        conn = get_db_connection()
        cursor = conn.cursor()

        # 构造字段列表（所有字段均用双引号包裹，sql.Identifier自动处理）
        fields = sql.SQL(',').join([
            sql.Identifier(FIELD_ID),
            sql.Identifier(FIELD_SHAP_BASE),
            sql.Identifier(FIELD_RAINFALL_COEF),
            sql.Identifier(FIELD_SHAP_SUM)
        ])
        table = sql.Identifier(TABLE_NAME)
        condition_field = sql.Identifier(FIELD_ID)

        query = sql.SQL("SELECT {} FROM {} WHERE {} = %s").format(fields, table, condition_field)
        cursor.execute(query, (feature_id,))
        row = cursor.fetchone()

        if row is None:
            return jsonify({'error': f'未找到 ID 为 {feature_id} 的要素'}), 404

        result = {
            'fid': fid_param,                     # 返回原始 fid 便于前端对应
            'id': row[0],
            'shap_base': row[1],
            'rainfall_coefficient': row[2],
            'shap_sum': row[3]
        }
        return jsonify(result), 200

    except psycopg2.Error as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': '数据库查询失败', 'detail': str(e)}), 500
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': '未知错误', 'detail': str(e)}), 500
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()