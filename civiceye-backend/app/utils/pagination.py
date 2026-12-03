def paginate_query(query, page: int = 1, per_page: int = 20, max_per_page: int = 250):
    page = max(1, page)
    per_page = max(1, min(per_page, max_per_page))
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    meta = {
        "page": pagination.page,
        "per_page": pagination.per_page,
        "total": pagination.total,
        "pages": pagination.pages,
    }
    return pagination.items, meta
