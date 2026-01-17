"""
数据导出 API
"""

from fastapi import APIRouter, HTTPException, status, Query
from typing import Optional

from schemas import DataExportQuery, DataExportResponse

router = APIRouter()


@router.get("/simulations/{simulation_id}/data", response_model=DataExportResponse)
async def export_simulation_data(
    simulation_id: str,
    start: Optional[int] = Query(None, description="起始 tick"),
    end: Optional[int] = Query(None, description="结束 tick"),
    format: str = Query("json", description="导出格式: json 或 csv")
) -> DataExportResponse:
    """导出仿真数据"""

    # 检查格式
    if format not in ["json", "csv"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="不支持的格式，仅支持 json 或 csv"
        )

    # TODO: 从数据库获取仿真数据
    # 临时返回空数据
    return DataExportResponse(
        simulation_id=simulation_id,
        data=[]
    )
