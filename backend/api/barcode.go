package api

import (
	"errors"
	"eylexander/bluraymanager/controller"
	"log"
	"net/http"

	"github.com/gin-gonic/gin"
)

// LookupBarcode returns the retail products matching an EAN/UPC barcode.
func (api *API) LookupBarcode(c *gin.Context) {
	barcode := c.Param("barcode")
	if barcode == "" {
		fail(c, http.StatusBadRequest, controller.ErrBarcodeRequired)
		return
	}

	items, err := api.ctrl.LookupBarcode(c.Request.Context(), barcode)
	if errors.Is(err, controller.ErrBarcodeRateLimited) {
		fail(c, http.StatusTooManyRequests, err)
		return
	}
	if err != nil {
		// The lookup service failed, not this server.
		log.Printf("barcode lookup %q: %v", barcode, err)
		fail(c, http.StatusBadGateway, controller.ErrBarcodeLookupFailed)
		return
	}

	c.JSON(http.StatusOK, gin.H{"items": items, "total": len(items)})
}
