# riskcompute_dalunwen.py
"""
滑坡综合风险指数计算模块
F = S × W
"""

def calculate_rainfall_contribution(rain_prior, rain_today, rainfall_coefficient):
    """
    计算降雨因子贡献度
    公式：0.0342 × 前期有效降雨 × 降雨影响系数 + 0.0148 × 当日降雨 × 降雨影响系数
    """
    return 0.0342 * rain_prior * rainfall_coefficient + 0.0148 * rain_today * rainfall_coefficient


def get_S(shap_combined):
    """
    根据SHAP综合指标（条件因子SHAP之和 + 降雨因子贡献度）确定赋值S
    区间及赋值规则：
        <0.9107      -> 0.2
        0.9107~1.4203 -> 0.4
        1.4203~1.9933 -> 0.6
        1.9933~2.5359 -> 0.8
        >2.5359       -> 1.0
    边界处理：左闭右开（下边界归入当前档，上边界归入下一档，大于等于2.5359归1.0）
    """
    if shap_combined < 0.9107:
        return 0.2
    elif shap_combined < 1.4203:
        return 0.4
    elif shap_combined < 1.9933:
        return 0.6
    elif shap_combined < 2.5359:
        return 0.8
    else:
        return 1.0


def get_W(water_rate):
    """
    根据库水位速率确定赋值W
    规则：
    库水位下降 (water_rate < 0):
        速率区间（water_rate为负值）：
            water_rate < -1.49          -> 1.0
            -1.49 ≤ water_rate < -1.2   -> 0.75
            -1.2 ≤ water_rate < -0.765  -> 0.25
            -0.765 ≤ water_rate < 0      -> 0.083
    库水位上升 (water_rate > 0):
        速率区间：
            water_rate < 1.22            -> 0.051
            1.22 ≤ water_rate < 1.7     -> 0.154
            water_rate ≥ 1.7            -> 0.205
    若 water_rate = 0，视为无变化，返回 0（风险最低）
    """
    if water_rate < 0:
        # 下降
        if water_rate < -1.49:
            return 1.0
        elif water_rate < -1.2:
            return 0.75
        elif water_rate < -0.765:
            return 0.25
        else:
            return 0.083
    elif water_rate > 0:
        # 上升
        if water_rate < 1.22:
            return 0.051
        elif water_rate < 1.7:
            return 0.154
        else:
            return 0.205
    else:
        # water_rate == 0
        return 0.0


def calculate_risk(water_rate, rain_today, rain_prior, rainfall_coefficient, shap_sum):
    """
    计算综合风险指数 F = S × W
    """
    rainfall_contrib = calculate_rainfall_contribution(rain_prior, rain_today, rainfall_coefficient)
    shap_combined = shap_sum + rainfall_contrib
    S = get_S(shap_combined)
    W = get_W(water_rate)
    F = S * W
    return F