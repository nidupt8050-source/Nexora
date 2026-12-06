
import fitz


def extract_pdf(file_path):
    """
    Extract text from a PDF document.

    Returns:
        A list containing the text from each page.
    """

    extracted_pages = []

    # Open the PDF document
    document = fitz.open(file_path)

    # Read each page
    for page_number, page in enumerate(document, start=1):

        text = page.get_text("text")

        extracted_pages.append({
            "page": page_number,
            "content": text.strip()
        })

    document.close()

    return extracted_pages
