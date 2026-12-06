
from docx import Document


def extract_docx(file_path):
    """
    Extract text from a Word document.

    Returns:
        A list containing document paragraphs and tables.
    """

    document = Document(file_path)

    extracted_content = []

    # Extract paragraphs
    for paragraph in document.paragraphs:

        text = paragraph.text.strip()

        if text:
            extracted_content.append({
                "type": "paragraph",
                "content": text,
                "style": paragraph.style.name
            })

    # Extract tables
    for table in document.tables:

        table_data = []

        for row in table.rows:

            row_data = []

            for cell in row.cells:
                row_data.append(cell.text.strip())

            table_data.append(row_data)

        extracted_content.append({
            "type": "table",
            "content": table_data
        })

    return extracted_content
